export type SeasonType = "Winter" | "Spring" | "Summer" | "Fall";

export type Person = {
    id: number;
    names: string[];
    members: Person[];
};

export type LinkesTypes = {
    anidb: number | null;
    anilist: number | null;
    kitsu: number | null;
    myanimelist: number | null;
}

export type JsonSong = {
    annId: number;
    annSongId: number;
    amqSongId?: number;
    animeENName: string;
    animeJPName: string;
    animeVintage: string;
    failedAt?: string;
    animeCategory?: string;
    animeType: string;
    songType: string;
    songName: string;
    songArtist: string;
    songArranger?: string;
    songCategory?: string;
    songComposer?: string;
    songDifficulty?: number;
    isRebroadcast?: boolean;
    songLength: number;
    HQ: string | null;
    MQ: string | null;
    audio: string | null;
    artists: Person[];
    composers: Person[];
    arrangers: Person[];
    linked_ids: LinkesTypes;
};

export declare interface iAniSongApi {
    fetchAllSong: (parse: string) => Promise<JsonSong[]>;
    fetchRandomAnime: (count: number) => Promise<JsonSong[]>;
    fetchArtistComposerById: (parse: number) => Promise<JsonSong[]>;
    fetchComposerById: (parse: number) => Promise<JsonSong[]>;
    fetchArtistById: (parse: number) => Promise<JsonSong[]>;
    fetchSongById: (parse: number) => Promise<JsonSong[]>;
    fetchSeasonSongs: (season: SeasonType, year: number) => Promise<JsonSong[]>;
    fetchBySongIds: (songIds: number[]) => Promise<JsonSong[]>;
};
