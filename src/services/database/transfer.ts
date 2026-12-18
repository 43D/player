import { importPlan, readSong, titleKey } from "./backup";
import { db } from "./useDexieDB";
import { configure } from "../preferences";
import { getMessages } from "../../i18n";
import type { PlaylistType } from "./DexieDB";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";

export async function addLibrary(songs: JsonSong[], playlists: PlaylistType[]) {
    const local = await db.songs.bulkGet(songs.map(song => song.annSongId));
    const fresh = songs.filter((_, i) => !local[i]);
    await db.songs.bulkAdd(fresh);
    const existing = await db.playlists.toArray();
    const ids = new Map<number, number>();
    let added = 0;
    for (const list of playlists) {
        const base = titleKey(list.title);
        const collision = existing.some(entry => titleKey(entry.title) === base);
        const same = existing.find(p => {
            const title = titleKey(p.title);
            const renamed = collision && title.startsWith(base) && /^ \(\d+\)$/.test(title.slice(base.length));
            return (title === base || renamed) && p.thumbnail === list.thumbnail
                && (p.description ?? "") === (list.description ?? "")
                && p.songsCollections.join() === list.songsCollections.join();
        });
        let id = same?.id;
        if (!id) {
            const plan = importPlan(list, existing, "create");
            const item = { ...plan, favorites: !!list.favorites && !existing.some(p => p.favorites) };
            id = await db.playlists.add(item);
            existing.push({ ...item, id });
            added++;
        }
        if (list.id) ids.set(list.id, id);
    }
    return { ids, added, songs: fresh.length };
}

function legacyLibrary() {
    return new Promise<{ songs: unknown[]; playlists: PlaylistType[] }>((resolve, reject) => {
        const request = indexedDB.open("SuperPlayer");
        const missing = () => reject(new Error(getMessages().noLegacy));
        // Opening an absent database would create it. Abort before any write.
        request.onupgradeneeded = () => request.transaction?.abort();
        request.onerror = missing;
        request.onsuccess = () => {
            const old = request.result;
            try {
                if (!old.objectStoreNames.contains("songs") || !old.objectStoreNames.contains("playlists")) return missing();
                const tx = old.transaction(["songs", "playlists"], "readonly");
                const songs = tx.objectStore("songs").getAll();
                const playlists = tx.objectStore("playlists").getAll();
                tx.oncomplete = () => resolve({ songs: songs.result, playlists: playlists.result });
                tx.onabort = () => reject(tx.error);
            } finally {
                old.close();
            }
        };
    });
}

function legacyValue(key: string) {
    try { return JSON.parse(localStorage.getItem(key) ?? "null"); }
    catch { return null; }
}

export async function migrateLegacy() {
    const old = await legacyLibrary();
    const songs: JsonSong[] = [];
    let skipped = 0;
    for (const raw of old.songs) {
        try { songs.push(readSong(raw, true)); } catch { skipped++; }
    }
    const lists: PlaylistType[] = [];
    for (const list of old.playlists) {
        if (typeof list?.title !== "string" || !list.title.trim() || !Array.isArray(list.songsCollections)) {
            skipped++;
            continue;
        }
        const ids = list.songsCollections.map(Number).filter(id => Number.isSafeInteger(id) && id > 0);
        skipped += list.songsCollections.length - ids.length;
        lists.push({ title: list.title.trim(), thumbnail: "", songsCollections: [...new Set(ids)] });
    }
    const saved = legacyValue("queue");
    const config = legacyValue("config");
    const order: number[] = Array.isArray(saved) ? saved.map(Number) : [];
    const selected = Number(config?.playNowId) || order[config?.playIndex];
    const summary = await db.transaction("rw", db.songs, db.playlists, db.queue, async () => {
        const result = await addLibrary(songs, lists);
        const queue = await db.queue.get(1);
        if (queue?.songsCollections.length || !order.length) return { ...result, current: null };
        const valid = order.filter(id => Number.isSafeInteger(id) && id > 0);
        const known = await db.songs.bulkGet(valid);
        const ids = [...new Set(valid.filter((_, i) => known[i]))];
        skipped += order.length - ids.length;
        if (ids.length) await db.queue.put({ id: 1, songsCollections: ids });
        return { ...result, current: ids.includes(selected) ? selected : ids[0] };
    });
    if (summary.current) configure({ lastPlayedSongId: summary.current });
    return { ...summary, skipped };
}
