import Dexie, { type Table } from "dexie";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";

export type PlaylistType = {
    id?: number;
    title: string;
    description?: string;
    createdAt?: string;
    updatedAt?: string;
    pinned?: boolean;
    category?: string;
    order?: number;
    artwork?: string[];
    favorites?: boolean;
    thumbnail: string;
    songsCollections: number[]; // ids de músicas
};

export type QueueType = {
    id?: number;
    songsCollections: number[]; // ids de músicas
};

export type ListenedType = {
    id?: number;
    id_rel: number;
    date: string;
    seconds?: number;
};

export type ThumbnailType = {
    annId: number;
    url: string;
    genres?: string[];
    updatedAt?: number;
};

export type Daily = {
    day: string;
    count: number;
    hours: number[];
    songs: Record<number, { count: number; last: string; measured: number; estimated: number }>;
};
export type CachedMedia = {
    annSongId: number;
    blob: Blob;
    size: number;
    url: string;
    video: boolean;
    // v2 did not distinguish automatic and manual downloads. Keep those files protected.
    mode?: "automatic" | "manual";
    savedAt?: number;
};

export class ASPDatabase extends Dexie {
    daily!: Table<Daily, string>;
    media!: Table<CachedMedia, number>;
    songs!: Table<JsonSong, number>;
    playlists!: Table<PlaylistType, number>;
    queue!: Table<QueueType, number>;
    listened!: Table<ListenedType, number>;
    listenedPlaylist!: Table<ListenedType, number>;
    thumbnails!: Table<ThumbnailType, number>;

    constructor() {
        super("ASP");
        // Keep the v1 stores and indexes compatible with existing installations.
        // Reads use primary keys, plus date and id_rel for playback history.
        this.version(1).stores({
            songs: "annSongId,annId,animeENName,animeJPName,animeVintage,animeType,arrangers,artists,composers,audio,HQ,MQ,songType,songName,songArtist",
            songsData: "annSongId,HQ,MQ,audio",
            playlists: "++id,title,thumbnail,songsCollections",
            queue: "++id,&songsCollections",
            listened: "++id,id_rel,date",
            listenedPlaylist: "++id,id_rel,date",
            thumbnails: "annId,url",
        });
        // Keep older records (including songsData). Only playback history uses secondary indexes.
        this.version(2).stores({
            songs: "annSongId", playlists: "++id", queue: "++id", thumbnails: "annId",
            daily: "day", media: "annSongId",
        });
        // Read sizes and eviction order without loading any audio blobs into the UI.
        this.version(3).stores({ media: "annSongId,[size+annSongId],[mode+savedAt]" });
        this.playlists.hook("creating", (_, list) => {
            list.createdAt ??= new Date().toISOString();
            list.updatedAt ??= list.createdAt;
        });
        this.playlists.hook("updating", () => ({ updatedAt: new Date().toISOString() }));
    }
};
