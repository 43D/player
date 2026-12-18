import { reorder } from "../queue/UniqueNumberList";
import { getMessages } from "../../i18n/index.ts";
import { db, library } from "./useDexieDB";
import { coverUrl, serializeBackup, importPlan, titleKey, type Backup, type ImportMode } from "./backup";
import type { PlaylistType } from "./DexieDB";

export function savePlaylist(name: string, cover: string, id?: number, source?: { title: string; ids: number[] }, description = "", options: Pick<PlaylistType, "category" | "pinned" | "artwork"> = {}) {
    return db.transaction("rw", db.playlists, async () => {
        const title = name.trim();
        if (!title) throw new Error(getMessages().enterName);
        const thumbnail = coverUrl(cover);
        if (!id && source && title === source.title) {
            const plan = importPlan({ title, thumbnail, songsCollections: source.ids }, await db.playlists.toArray(), "create");
            return db.playlists.add({ ...plan, description, ...options });
        }
        const collision = await db.playlists.filter(p => p.id !== id && titleKey(p.title) === titleKey(title)).first();
        if (collision) throw new Error(getMessages().duplicate);
        if (id) {
            if (!await db.playlists.update(id, { title, thumbnail, description, ...options })) throw new Error(getMessages().playlistMissing);
            return id;
        }
        return db.playlists.add({ title, thumbnail, description, ...options, songsCollections: source?.ids ?? [] });
    });
}

export async function deletePlaylist(playlist: PlaylistType) {
    if (!playlist.id || !window.confirm(getMessages().confirmDelete(playlist.title))) return false;
    const id = playlist.id;
    await db.transaction("rw", db.playlists, db.listenedPlaylist, async () => {
        await db.playlists.delete(id);
        await db.listenedPlaylist.where("id_rel").equals(id).delete();
    });
    return true;
}

export async function exportPlaylist(id: number) {
    const playlist = await db.playlists.get(id);
    if (!playlist) throw new Error(getMessages().playlistMissing);
    const songs = await library.getSongsByIds(playlist.songsCollections);
    if (songs.length !== playlist.songsCollections.length) throw new Error(getMessages().backupError);
    const link = document.createElement("a");
    const blob = new Blob([serializeBackup(playlist, songs)], { type: "application/json" });
    link.href = URL.createObjectURL(blob);
    link.download = playlist.title.replace(/[\\/:*?"<>|]/g, "_") + ".playlist.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function importPlaylist(backup: Backup, mode: ImportMode, targetId?: number) {
    return db.transaction("rw", db.playlists, db.songs, async () => {
        const playlist = importPlan(backup.playlist, await db.playlists.toArray(), mode, targetId);
        // Keep richer local metadata when importing a legacy file.
        const local = await db.songs.bulkGet(backup.playlist.songsCollections);
        const missing = backup.songs.filter((_, index) => !local[index]);
        if (missing.length) await db.songs.bulkAdd(missing);
        return db.playlists.put(playlist);
    });
}

export function movePlaylistSong(playlistId: number, song: number, target: number) {
    return db.playlists.where("id").equals(playlistId).modify(list => {
        list.songsCollections = reorder(list.songsCollections, song, target);
    });
}

export function editTracks(id: number, songs: number[], remove = false) {
    return db.transaction("rw", db.playlists, async () => {
        const list = await db.playlists.get(id);
        if (!list) throw new Error(getMessages().playlistMissing);
        const selected = new Set(songs);
        const next = remove ? list.songsCollections.filter(song => !selected.has(song))
            : [...new Set([...list.songsCollections, ...songs])];
        if (list.songsCollections.length === next.length) return;
        list.songsCollections = next;
        await db.playlists.put(list);
    });
}

export function toggleFavorite(id: number) {
    return db.transaction("rw", db.playlists, async () => {
        const lists = await db.playlists.toArray();
        const existing = lists.find(p => p.favorites);
        if (existing?.id) return editTracks(existing.id, [id], existing.songsCollections.includes(id));
        const plan = importPlan({ title: getMessages().favorite, thumbnail: "", songsCollections: [id] }, lists, "create");
        await db.playlists.add({ ...plan, favorites: true });
    });
}

export function moveList(id: number, delta: number) {
    return db.transaction("rw", db.playlists, async () => {
        const lists = (await db.playlists.toArray()).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));
        const i = lists.findIndex(list => list.id === id);
        if (i < 0 || !lists[i + delta]) return;
        lists.splice(i + delta, 0, ...lists.splice(i, 1));
        await db.playlists.bulkPut(lists.map((list, order) => ({ ...list, order })));
    });
}
