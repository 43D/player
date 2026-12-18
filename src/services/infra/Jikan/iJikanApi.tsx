export type AnimeStatisticsScoreType = {
    score: number;
    votes: number;
    percentage: number;
};

export type AnimeStatisticsType = {
    data: {
        status: {
            inProgress: number;
            completed: number;
            onHold: number;
            dropped: number;
            planned: number;
            total: number;
        };
        scores: AnimeStatisticsScoreType[];
    };
};

export type AnimePicturesType = {
    data: {
        imageUrl: string;
        thumbnailUrl: string;
    }[];
};

export type JikanAnimeDataType = {
    data: {
        malId: number;
        url: string;
        title: string;
        titleEnglish: string | null;
        imageUrl: string;
        images: {
            small: string;
            medium: string;
            large: string;
        };
        type: string;
        episodes: number | null;
        status: string;
        airing: boolean;
        aired: {
            from: string | null;
            to: string | null;
            string: string;
        };
        season: string | null;
        year: number | null;
        duration: string;
        score: number;
        scoredBy: number;
        source: string;
        genres: {
            malId: number;
            name: string;
            url: string;
        }[];
        themes: {
            malId: number;
            name: string;
            url: string;
        }[];
    };
};

export declare interface iJikanApi {
    findAnime: (names: string[], year: string) => Promise<number | undefined>;
    getAnimeData: (mal_id: number) => Promise<JikanAnimeDataType>;
    getAnimeStatistics: (mal_id: number) => Promise<AnimeStatisticsType>;
    getAnimePictures: (mal_id: number) => Promise<AnimePicturesType>;
};
