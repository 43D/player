
export type RelatedType = {
    id: string;
    type: string;
    name: string;
};

export type LinksType = {
    url: string;
    name: string;
};

export type AnimeAnnRelatedType = {
    next: RelatedType[];
    prev: RelatedType[];
};

export type AnimeAnnDataType = {
    id: string;
    name: string;
    mainName: string;
    titles: string[];
    scoreReviewer: string;
    score: string;
    vintage: string;
    synopsis: string;
    year: string;
    related: AnimeAnnRelatedType;
    image_cover: string;
    links: LinksType[];
    studios: string[];
    type: string;
    episodes: string;
}

export declare interface iAnnApi {
    getRelatedTitles: (ids: number[]) => Promise<Map<string, { name: string; manga: boolean }>>;
    getAnimeData: (idAnime: number) => Promise<AnimeAnnDataType>;
};
