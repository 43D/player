import Dexie, { type Table } from "dexie";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";

export type SongDateType = {
    annSongId: number;
    HQ?: string;
    MQ?: string;
    audio?: string;
};

export type PlaylistType = {
    id?: number;
    title: string;
    thumbnail: string;
    songsCollections: number[]; // ids de músicas
};

export type QueueType = {
    id?: number;
    songsCollections: number[]; // ids de músicas
};

export type ListenedType = {
    id_rel: number;
    date: string;
};

export type ThumbnailType = {
    annId: number;
    url: string;
};

export class ASPDatabase extends Dexie {
    songs!: Table<JsonSong, number>;
    songsData!: Table<SongDateType, number>;
    playlists!: Table<PlaylistType, number>;
    queue!: Table<QueueType, number>;
    listened!: Table<ListenedType, number>;
    listenedPlaylist!: Table<ListenedType, number>;
    thumbnails!: Table<ThumbnailType, number>;

    constructor() {
        super("ASP");
        this.version(1).stores({
            songs: "annSongId,annId,animeENName,animeJPName,animeVintage,animeType,arrangers,artists,composers,audio,HQ,MQ,songType,songName,songArtist",
            songsData: "annSongId,HQ,MQ,audio",
            playlists: "++id,title,thumbnail,songsCollections",
            queue: "++id,&songsCollections",
            listened: "++id,id_rel,date",
            listenedPlaylist: "++id,id_rel,date",
            thumbnails: "annId,url",
        });
    }
};