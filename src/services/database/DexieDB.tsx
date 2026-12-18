import Dexie, { type Table } from "dexie";
import type { JsonSong } from "../infra/AniSong/iAniSongApi";

export type PlaylistType = {
    id?: number;
    title: string;
    description?: string;
    createdAt?: string;
    updatedAt?: string;
    favorites?: boolean;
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
    seconds?: number;
};

export type ThumbnailType = {
    annId: number;
    url: string;
    updatedAt?: number;
};

export class ASPDatabase extends Dexie {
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
        this.playlists.hook("creating", (_, list) => {
            list.createdAt ??= new Date().toISOString();
            list.updatedAt ??= list.createdAt;
        });
        this.playlists.hook("updating", () => ({ updatedAt: new Date().toISOString() }));
    }
};
