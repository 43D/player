import { db } from "./useDexieDB";
import { getConfig } from "../preferences";
import { offlineAudioURL } from "../mediaSources";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";

const cap = 500 * 1024 ** 2;
const pending = new Map<number, { controller: AbortController; automatic: boolean }>();
const listeners = new Set<() => void>();

export function subscribeDownloads(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export const isDownloading = (id: number) => pending.has(id);

export function cancelAutomaticDownloads() {
    for (const job of pending.values()) if (job.automatic) job.controller.abort();
}

export async function clearDownloads() {
    for (const job of pending.values()) job.controller.abort();
    await db.media.clear();
}

export async function saveAudio(song: JsonSong, mode: "automatic" | "manual", server = getConfig().server) {
    const { annSongId } = song;
    const automatic = mode === "automatic";
    const url = offlineAudioURL(song, server, location.hostname);
    if (!url || pending.has(annSongId) || (automatic && !getConfig().offlineMedia)) return;
    if (!navigator.onLine) {
        if (automatic) return;
        throw new Error("Offline");
    }
    const controller = new AbortController();
    pending.set(annSongId, { controller, automatic });
    listeners.forEach(listener => listener());
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]);
    try {
        if (await db.media.get(annSongId)) return;
        const available = async () => cap - (await db.media.toArray()).reduce((n, row) => n + row.size, 0);
        const room = await available();
        if (room <= 0) throw new Error();
        const response = await fetch(url, { signal, credentials: "omit", mode: "cors" });
        const size = Number(response.headers.get("content-length"));
        const type = response.headers.get("content-type") ?? "";
        if (response.status !== 200 || /no-store/i.test(response.headers.get("cache-control") ?? "") ||
            !/^audio\//i.test(type) || size > room) throw new Error();
        const estimate = await navigator.storage?.estimate?.();
        const free = (estimate?.quota ?? Infinity) - (estimate?.usage ?? 0);
        if (size > free) throw new Error();
        if (!response.body) throw new Error();
        const reader = response.body.getReader();
        const chunks: BlobPart[] = [];
        let bytes = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > Math.min(room, free)) throw new Error();
            chunks.push(value);
        }
        if (!bytes || (size && bytes !== size && !response.headers.has("content-encoding"))) throw new Error();
        const blob = new Blob(chunks, { type });
        await db.transaction("rw", db.media, async () => {
            if (await db.media.get(annSongId)) return;
            if (blob.size > await available()) throw new Error();
            if (!signal.aborted && (!automatic || getConfig().offlineMedia)) {
                await db.media.put({ annSongId, blob, size: blob.size, video: false, url });
            }
        });
    } catch (error) {
        if (!controller.signal.aborted) throw error;
    } finally {
        controller.abort();
        pending.delete(annSongId);
        listeners.forEach(listener => listener());
    }
}
