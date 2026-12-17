export type SeasonType = "Winter" | "Spring" | "Summer" | "Fall";

type Composer = {
    id: number;
    names: string[];
    members: Composer[];
};

type Artist = {
    id: number;
    names: string[];
    members: Composer[];
};

type Arranger = {
    id: number;
    names: string[];
    members: Composer[];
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
    amqSongId: number;
    animeENName: string;
    animeJPName: string;
    animeVintage: string;
    animeCategory: string;
    animeType: string;
    songType: string;
    songName: string;
    songArtist: string;
    songArranger: string;
    songCategory: string;
    songComposer: string;
    songDifficulty: number;
    isRebroadcast: boolean;
    songLength: number;
    HQ: string;
    MQ: string;
    audio: string;
    artists: Artist[];
    composers: Composer[];
    arrangers: Arranger[];
    linked_ids: LinkesTypes;
};

export declare interface iAniSongApi {
    fetchAllSong: (parse: string) => Promise<JsonSong[]>;
    fetchRandomAnime: () => Promise<JsonSong[]>;
    fetchArtistComposerById: (parse: number) => Promise<JsonSong[]>;
    fetchComposerById: (parse: number) => Promise<JsonSong[]>;
    fetchArtistById: (parse: number) => Promise<JsonSong[]>;
    fetchSongById: (parse: number) => Promise<JsonSong[]>;
    fetchSeasonSongs: (season: SeasonType, year: number) => Promise<JsonSong[]>;
    fetchSongByListId: (annIds: number[]) => Promise<JsonSong[]>;
};