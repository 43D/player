import { getMessages } from "../../i18n/index.ts";
import { ASPDatabase, type PlaylistType, type QueueType, type SongDateType, type ThumbnailType } from "./DexieDB";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";

export type PlaylistTypeWithListenedCount = PlaylistType & { listenedCount: number };

export declare interface iDexieDB {
    getSong: (annSongId: number) => Promise<JsonSong | undefined>;
    getSongByAnnId: (annId: number) => Promise<JsonSong[]>;
    getSongsByAnnIds: (annIds: number[]) => Promise<JsonSong[]>;
    getSongsByIds: (annSongIds: number[]) => Promise<JsonSong[]>;
    getSongData: (annSongId: number) => Promise<SongDateType | undefined>;
    putSongData: (annSongId: number, HQ?: string, MQ?: string, audio?: string) => Promise<number>;
    putSong: (song: JsonSong) => Promise<number>;
    putSongs: (songs: JsonSong[]) => Promise<number>;
    putThumbnail: (annId: number, url: string) => Promise<number>;
    getThumbnail: (annId: number) => Promise<ThumbnailType | undefined>;
    updateListenedSong: (annSongId: number) => Promise<number>;
    getListenedCounts: () => Promise<Record<number, number>>;
    getListenedCountsByPeriod: (startDate: Date, endDate: Date) => Promise<Record<number, number>>;
    updateListenedPlaylist: (playlistId: number) => Promise<number>;
    getListenedPlaylistCounts: () => Promise<Record<number, number>>;
    getListenedPlaylistCountsByPeriod: (startDate: Date, endDate: Date) => Promise<Record<number, number>>;
    createPlaylist: (title: string, thumbnail: string, songsCollections: number[]) => Promise<number>;
    getPlaylist: (id: number) => Promise<PlaylistTypeWithListenedCount | undefined>;
    getAllPlaylists: () => Promise<PlaylistTypeWithListenedCount[]>;
    addSongToPlaylist: (playlistId: number, songId: number) => Promise<void>;
    removeSongFromPlaylist: (playlistId: number, songId: number) => Promise<void>;
    saveQueue: (songsCollections: number[]) => Promise<number>;
    getQueue: () => Promise<QueueType | undefined>;
}

const createRepository = (db: ASPDatabase): iDexieDB => {
    const getSong = (annSongId: number) => db.songs.get(annSongId);

    const getSongByAnnId = (annId: number) => db.songs.where("annId").equals(annId).toArray();

    const getSongsByAnnIds = (annIds: number[]) => db.songs.where("annId").anyOf(annIds).toArray();

    const getSongsByIds = (annSongIds: number[]) => db.songs.bulkGet(annSongIds).then(rows => rows.filter((row): row is JsonSong => !!row));

    const putSong = (song: JsonSong) => db.songs.put(song);

    const putSongs = (songs: JsonSong[]) => db.songs.bulkPut(songs);

    const putThumbnail = (annId: number, url: string) => db.thumbnails.put({ annId, url });

    const getThumbnail = (annId: number) => db.thumbnails.get(annId);

    const updateListenedSong = (annSongId: number) => db.listened.put({ id_rel: annSongId, date: new Date().toISOString() });

    const groupCountsBySong = (rows: { id_rel: number }[]) => rows.reduce<Record<number, number>>((counts, row) => {
        counts[row.id_rel] = (counts[row.id_rel] ?? 0) + 1;
        return counts;
    }, {});

    const getListenedCounts = async () => {
        const rows = await db.listened.toArray();
        return groupCountsBySong(rows);
    };

    const getListenedCountsByPeriod = async (
        startDate: Date,
        endDate: Date
    ) => {
        const rows = await db.listened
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

    const putSongData = (annSongId: number, HQ?: string, MQ?: string, audio?: string) => db.songsData.put({ annSongId, HQ, MQ, audio });

    const getSongData = (annSongId: number) => db.songsData.get(annSongId);

    const createPlaylist = (title: string, thumbnail: string, songsCollections: number[]) => db.playlists.add({ title, thumbnail, songsCollections });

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

    const saveQueue = (songsCollections: number[]) => db.queue.put({ id: 1, songsCollections });

    const getQueue = () => db.queue.get(1);

    return {
        getSong,
        getSongByAnnId,
        getSongsByAnnIds,
        getSongsByIds,
        getSongData,
        putSongData,
        putSongs,
        putSong,
        putThumbnail,
        getThumbnail,
        updateListenedSong,
        getListenedCounts,
        getListenedPlaylistCounts,
        getListenedPlaylistCountsByPeriod,
        saveQueue,
        getQueue,
        updateListenedPlaylist,
        getListenedCountsByPeriod,
        createPlaylist,
        getPlaylist,
        getAllPlaylists,
        addSongToPlaylist,
        removeSongFromPlaylist
    };
};

export const db = new ASPDatabase();
export const library = createRepository(db);
