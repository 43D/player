import { db } from "./useDexieDB";
import { getConfig } from "../preferences";
import type { MediaSource } from "../mediaSources";

const cap = 500 * 1024 ** 2;
const pending = new Map<number, AbortController>();

export function cancelDownloads() {
    pending.forEach(controller => controller.abort());
}

export async function clearDownloads() {
    cancelDownloads();
    await db.media.clear();
}

export async function saveMedia(annSongId: number, source: MediaSource) {
    if (pending.has(annSongId) || !navigator.onLine || !getConfig().offlineMedia) return;
    const controller = new AbortController();
    pending.set(annSongId, controller);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]);
    try {
        if (await db.media.get(annSongId)) return;
        const available = async () => cap - (await db.media.toArray()).reduce((n, row) => n + row.size, 0);
        const room = await available();
        if (room <= 0) throw new Error();
        const response = await fetch(source.url, { signal, credentials: "omit", mode: "cors" });
        const size = Number(response.headers.get("content-length"));
        const type = response.headers.get("content-type") ?? "";
        if (response.status !== 200 || /no-store/i.test(response.headers.get("cache-control") ?? "") ||
            !/^(audio\/|video\/|application\/octet-stream)/i.test(type) || size > room) throw new Error();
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
            if (!signal.aborted && getConfig().offlineMedia) {
                await db.media.put({ annSongId, blob, size: blob.size, video: source.video, url: source.url });
            }
        });
    } catch (error) {
        if (!controller.signal.aborted) throw error;
    } finally {
        controller.abort();
        pending.delete(annSongId);
    }
}
