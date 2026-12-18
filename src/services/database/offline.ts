import { db } from "./useDexieDB";
import { configure, getConfig } from "../preferences";
import { offlineAudioURL } from "../mediaSources";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";
import { estimateStorage, evictionPlan, MiB, summarizeDownloads, validDownloadLimit } from "./downloadPolicy";
import { storageKey } from "./storageErrors";

const pending = new Map<number, { controller: AbortController; automatic: boolean }>();
const listeners = new Set<() => void>();

export async function getDownloads() {
    const [sizes, oldest] = await Promise.all([
        db.media.orderBy("[size+annSongId]").keys(),
        db.media.where("[mode+savedAt]").between(["automatic", 0], ["automatic", Number.MAX_SAFE_INTEGER], true, true).primaryKeys(),
    ]);
    return summarizeDownloads(sizes, oldest);
}

export async function setAutomaticLimit(limitMiB: number) {
    if (!validDownloadLimit(limitMiB)) throw new RangeError();
    await db.transaction("rw", db.media, async () => {
        const remove = evictionPlan(await getDownloads(), limitMiB * MiB);
        await db.media.bulkDelete(remove);
    });
    configure({ automaticLimitMiB: limitMiB });
}

export function keepDownload(id: number) {
    return db.media.update(id, { mode: "manual" });
}

class AutomaticLimitExceeded extends Error {}

export function downloadError(error: unknown) {
    return error instanceof AutomaticLimitExceeded ? "automaticTooLarge" : storageKey(error) ?? "offlineFailed";
}

export function subscribeDownloads(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export const isDownloading = (id: number) => pending.has(id);

export function cancelAutomaticDownloads() {
    for (const job of pending.values()) if (job.automatic) job.controller.abort();
}

export async function clearDownloads(automaticOnly = false) {
    if (automaticOnly) {
        cancelAutomaticDownloads();
        await db.transaction("rw", db.media, async () => {
            await db.media.bulkDelete([...(await getDownloads()).automatic]);
        });
        return;
    }
    for (const job of pending.values()) job.controller.abort();
    await db.media.clear();
}

export async function saveAudio(song: JsonSong, mode: "automatic" | "manual", server = getConfig().server) {
    const { annSongId } = song;
    const automatic = mode === "automatic";
    const url = offlineAudioURL(song, server, location.hostname);
    if (!url || pending.has(annSongId) || (automatic && !getConfig().offlineMedia)) return;
    const controller = new AbortController();
    pending.set(annSongId, { controller, automatic });
    listeners.forEach(listener => listener());
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]);
    try {
        const existing = await db.media.get(annSongId);
        if (existing) {
            if (!automatic && existing.mode === "automatic") await keepDownload(annSongId);
            return;
        }
        if (!navigator.onLine) {
            if (automatic) return;
            throw new Error("Offline");
        }
        const response = await fetch(url, { signal, credentials: "omit", mode: "cors" });
        const size = Number(response.headers.get("content-length"));
        const type = response.headers.get("content-type") ?? "";
        if (response.status !== 200 || /no-store/i.test(response.headers.get("cache-control") ?? "") ||
            !/^audio\//i.test(type)) throw new Error();
        const checkSize = (bytes: number) => {
            if (automatic && bytes > getConfig().automaticLimitMiB * MiB) throw new AutomaticLimitExceeded();
        };
        checkSize(size);
        if (!response.body) throw new Error();
        // Stop oversized transfers early, even if the server omits Content-Length.
        const initialFree = (await estimateStorage())?.free ?? Infinity;
        let reclaimable: number | undefined;
        const checkRoom = async (bytes: number) => {
            reclaimable ??= (await getDownloads()).automaticBytes;
            if (bytes > initialFree + reclaimable) throw new DOMException("Not enough storage", "QuotaExceededError");
        };
        if (size > initialFree) await checkRoom(size);
        const reader = response.body.getReader();
        const chunks: BlobPart[] = [];
        let bytes = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            checkSize(bytes);
            if (bytes > initialFree + (reclaimable ?? 0)) await checkRoom(bytes);
            chunks.push(value);
        }
        if (!bytes || (size && bytes !== size && !response.headers.has("content-encoding"))) throw new Error();
        const blob = new Blob(chunks, { type });
        const { free = Infinity } = await estimateStorage() ?? {};
        // Evict only after a complete download. A failed write rolls back every removal.
        await db.transaction("rw", db.media, async () => {
            signal.throwIfAborted();
            const concurrent = await db.media.get(annSongId);
            if (concurrent) {
                if (!automatic && concurrent.mode === "automatic") await keepDownload(annSongId);
                return;
            }
            if (automatic && !getConfig().offlineMedia) return;
            checkSize(blob.size);
            if (automatic || blob.size > free) {
                const downloads = await getDownloads();
                const limit = automatic ? getConfig().automaticLimitMiB * MiB : Infinity;
                const remove = evictionPlan(downloads, limit, automatic ? blob.size : 0, blob.size - free);
                await db.media.bulkDelete(remove);
            }
            signal.throwIfAborted();
            await db.media.put({ annSongId, blob, size: blob.size, video: false, url, mode, savedAt: Date.now() });
            signal.throwIfAborted();
        });
    } catch (error) {
        if (!controller.signal.aborted) throw error;
    } finally {
        controller.abort();
        pending.delete(annSongId);
        listeners.forEach(listener => listener());
    }
}
