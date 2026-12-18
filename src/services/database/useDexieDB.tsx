import { getMessages } from "../../i18n/index.ts";
import { ASPDatabase, type PlaylistType } from "./DexieDB";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";

export type PlaylistTypeWithListenedCount = PlaylistType & { listenedCount: number };

const createRepository = (db: ASPDatabase) => {
    const getSong = (annSongId: number) => db.songs.get(annSongId);

    const getSongsByIds = (annSongIds: number[]) => db.songs.bulkGet(annSongIds).then(rows => rows.filter((row): row is JsonSong => !!row));

    const putSongs = (songs: JsonSong[], signal?: AbortSignal) =>
        db.transaction("rw", db.songs, async () => {
            const unique = [...new Map(songs.map(song => [song.annSongId, song])).values()];
            const stored = await db.songs.bulkGet(unique.map(song => song.annSongId));
            for (const [i, song] of unique.entries()) {
                const failure = stored[i]?.failedAt;
                if (failure) unique[i] = { ...song, failedAt: failure };
            }
            signal?.throwIfAborted();
            const changed = unique.filter((song, i) => !stored[i] || JSON.stringify(song) !== JSON.stringify(stored[i]));
            if (changed.length) await db.songs.bulkPut(changed);
            signal?.throwIfAborted();
        });

    // Only remote anime artwork is cached here. Playlist covers belong to the user.
    const coverTTL = 30 * 86400000;
    let nextCleanup = 0;
    const putThumbnail = (annId: number, url: string, genres?: string[]) =>
        db.transaction("rw", db.thumbnails, async () => {
            const now = Date.now();
            if (now >= nextCleanup) {
                await db.thumbnails.filter(item => (item.updatedAt ?? 0) <= now - coverTTL).delete();
                nextCleanup = now + 86400000;
            }
            const saved = await db.thumbnails.get(annId);
            if (saved?.url === url && (!genres?.length || saved.genres?.join() === genres.join()) && (saved.updatedAt ?? 0) > now - coverTTL) return annId;
            return db.thumbnails.put({ annId, url: url || saved?.url || "", genres: genres?.length ? genres : saved?.genres, updatedAt: now });
        });

    const getThumbnail = async (annId: number) => {
        const item = await db.thumbnails.get(annId);
        if (item && (item.updatedAt ?? 0) > Date.now() - coverTTL) return item;
    };


    const groupCountsBySong = (rows: { id_rel: number }[]) => rows.reduce<Record<number, number>>((counts, row) => {
        counts[row.id_rel] = (counts[row.id_rel] ?? 0) + 1;
        return counts;
    }, {});

    const updateListenedPlaylist = (playlistId: number) => db.listenedPlaylist.put({ id_rel: playlistId, date: new Date().toISOString() });

    const getListenedPlaylistCounts = async () => {
        const rows = await db.listenedPlaylist.toArray();
        return groupCountsBySong(rows);
    };

    const getListenedPlaylistCountsByPeriod = async (
        startDate: Date,
        endDate: Date
    ) => {
        const rows = await db.listenedPlaylist
            .where("date")
            .between(
                startDate.toISOString(),
                endDate.toISOString(),
                true,
                true
            )
            .toArray();

        return groupCountsBySong(rows);
    };

    const getPlaylist = async (id: number) => {
        const playlist = await db.playlists.get(id);
        if (!playlist) return undefined;
        const listenedCount = await db.listenedPlaylist.where("id_rel").equals(id).count();
        return { ...playlist, listenedCount };
    };

    const getAllPlaylists = async () => {
        const [playlists, counts] = await Promise.all([db.playlists.toArray(), getListenedPlaylistCounts()]);
        return playlists.map(playlist => ({ ...playlist, listenedCount: counts[playlist.id!] ?? 0 }));
    };

    const addSongToPlaylist = (playlistId: number, songId: number) =>
        db.transaction("rw", db.playlists, async () => {
            const playlist = await db.playlists.get(playlistId);
            if (!playlist) throw new Error(getMessages().playlistMissing);
            if (playlist.songsCollections.includes(songId)) throw new Error(getMessages().duplicateSong);
            playlist.songsCollections.push(songId);
            await db.playlists.put(playlist);
        });

    const removeSongFromPlaylist = async (playlistId: number, songId: number) => {
        await db.playlists.where("id").equals(playlistId).modify(playlist => {
            playlist.songsCollections = playlist.songsCollections.filter(id => id !== songId);
        });
    };

    const saveQueue = (change: (previous: number[]) => readonly number[]) =>
        db.transaction("rw", db.queue, async () => {
            const saved = (await db.queue.get(1))?.songsCollections ?? [];
            const next = change(saved);
            if (saved.length !== next.length || saved.some((id, i) => id !== next[i])) {
                await db.queue.put({ id: 1, songsCollections: [...next] });
            }
        });

    const getQueue = () => db.queue.get(1);

    return {
        getSong,
        getSongsByIds,
        putSongs,
        putThumbnail,
        getThumbnail,
        getListenedPlaylistCountsByPeriod,
        saveQueue,
        getQueue,
        updateListenedPlaylist,
        getPlaylist,
        getAllPlaylists,
        addSongToPlaylist,
        removeSongFromPlaylist
    };
};

export const db = new ASPDatabase();
export const library = createRepository(db);
