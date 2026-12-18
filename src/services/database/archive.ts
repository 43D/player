import { rebuildHistory } from "./history";
import { getMessages } from "../../i18n";
import { configure, getConfig } from "../preferences";
import { readConfig } from "../settings";
import { titleKey, coverUrl, readSong, playlistMetadata } from "./backup";
import type { ListenedType, PlaylistType } from "./DexieDB";
import { addLibrary } from "./transfer";
import { db } from "./useDexieDB";

function invalid(): never { throw new Error(getMessages().invalidBackup); }

function id(value: unknown): number {
    return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : invalid();
}

function ids(value: unknown) {
    if (!Array.isArray(value)) return invalid();
    return [...new Set(value.map(id))];
}

function historyRows(rows: ListenedType[]) {
    if (!Array.isArray(rows)) return invalid();
    return rows.map(row => {
        if (typeof row?.date !== "string" || !Number.isFinite(Date.parse(row.date))) return invalid();
        if (row.seconds != null && (!Number.isFinite(row.seconds) || row.seconds < 0)) return invalid();
        return { id_rel: id(row.id_rel), seconds: row.seconds, date: new Date(row.date).toISOString() };
    });
}

export function parseArchive(text: string) {
    const data = JSON.parse(text);
    if (data?.format !== "ASP-1" || typeof data.full !== "boolean" ||
        !Array.isArray(data.songs) || !Array.isArray(data.playlists)) return invalid();
    const songs = (data.songs as unknown[]).map(s => readSong(s, true));
    const playlists = (data.playlists as PlaylistType[]).map(p => {
        if (typeof p?.title !== "string" || !p.title.trim() || typeof p.thumbnail !== "string") return invalid();
        return { ...playlistMetadata(p), favorites: p.favorites === true, id: id(p.id), title: p.title.trim(), thumbnail: coverUrl(p.thumbnail), songsCollections: ids(p.songsCollections) };
    });
    if (new Set(playlists.map(p => p.id)).size !== playlists.length ||
        new Set(songs.map(s => s.annSongId)).size !== songs.length) return invalid();
    if (data.full && (!data.config || typeof data.config !== "object" || Array.isArray(data.config))) return invalid();
    const settings = data.full ? readConfig(JSON.stringify(data.config), null) : null;
    return { songs, playlists, settings, queue: settings ? ids(data.queue) : [],
        listened: settings ? historyRows(data.listened) : [],
        listenedPlaylist: settings ? historyRows(data.listenedPlaylist) : [] };
}

export async function exportArchive(full: boolean) {
    const text = await db.transaction("r", db.tables, async () => {
        const playlists = await db.playlists.toArray();
        const songs = full ? await db.songs.toArray() :
            await db.songs.where("annSongId").anyOf(playlists.flatMap(p => p.songsCollections)).toArray();
        const extra = full ? {
            config: getConfig(), queue: (await db.queue.get(1))?.songsCollections ?? [],
            listened: await db.listened.toArray(), listenedPlaylist: await db.listenedPlaylist.toArray(),
        } : {};
        return JSON.stringify({ format: "ASP-1", full, playlists, songs, ...extra });
    });
    parseArchive(text);
    const link = document.createElement("a");
    link.download = full ? "player.asp.json" : "playlists.asp.json";
    link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function mergeEvents(table: typeof db.listened, rows: ListenedType[]) {
    const key = (row: ListenedType) => row.id_rel + "/" + row.date;
    const merged = new Map<string, ListenedType>();
    const remove: number[] = [];
    const changes = new Set<string>();
    for (const row of [...await table.toArray(), ...rows]) {
        const k = key(row);
        const prev = merged.get(k);
        if (!prev) {
            merged.set(k, row);
            if (!row.id) changes.add(k);
        } else {
            if (row.id) remove.push(row.id);
            if ((row.seconds ?? -1) > (prev.seconds ?? -1)) {
                prev.seconds = row.seconds;
                changes.add(k);
            }
        }
    }
    await table.bulkDelete(remove);
    await table.bulkPut([...changes].map(k => merged.get(k)!));
}

export async function restoreArchive(text: string) {
    const archive = parseArchive(text);
    const t = getMessages();
    const titles = new Set((await db.playlists.toArray()).map(list => titleKey(list.title)));
    const conflicts = archive.playlists.filter(list => {
        const name = titleKey(list.title);
        if (titles.has(name)) return true;
        titles.add(name);
        return false;
    });
    const kept = (await db.songs.bulkGet(archive.songs.map(song => song.annSongId))).filter(Boolean).length;
    const preview = [t.playlists + " · " + archive.playlists.length, t.songCount(archive.songs.length),
        t.keptSongs + " · " + kept, t.conflicts + " · " + conflicts.length,
        conflicts.slice(0, 10).map(list => list.title).join(", ")];
    if (archive.settings) preview.push(t.queue + " · " + archive.queue.length, t.history + " · " + archive.listened.length,
        t.restoreChanges);
    if (!confirm([...preview, "", t.confirmRestore].join("\n"))) return;
    const result = await db.transaction("rw", db.tables, async () => {
        const result = await addLibrary(archive.songs, archive.playlists);
        if (archive.settings) {
            await db.queue.put({ id: 1, songsCollections: archive.queue });
            await mergeEvents(db.listened, archive.listened);
            await rebuildHistory();
            const mapped = archive.listenedPlaylist.flatMap(row => {
                const mappedId = result.ids.get(row.id_rel);
                return mappedId ? [{ ...row, id_rel: mappedId }] : [];
            });
            await mergeEvents(db.listenedPlaylist, mapped);
        }
        return result;
    });
    if (archive.settings) {
        const { offlineMedia, automaticLimitMiB } = getConfig();
        configure({ ...archive.settings, offlineMedia, automaticLimitMiB });
        location.reload();
    }
    return result;
}
