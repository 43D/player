import type { iAniSongApi, JsonSong, SeasonType } from "./iAniSongApi";

export const AniSongApi = (): iAniSongApi => {
    const getHost = () => {
        if (window.location.hostname.includes("discordsays.com"))
            return 'https://' + window.location.hostname + "/anisong";
        return 'https://anisongdb.com/api';
    };

    const fetchApi = async (url: string, requestOptions: RequestInit): Promise<JsonSong[]> => {
        const response = await fetch(url, requestOptions);
        if (!response.ok)
            throw new Error('Erro na solicitação');

        const resultText = await response.text();
        const result = JSON.parse(resultText);
        return result;
    };

    const post = (url: string, payload: any) => {
        const myHeaders = new Headers();
        myHeaders.append("Content-Type", "application/json");
        const requestOptions: RequestInit = {
            method: "POST",
            headers: myHeaders,
            body: JSON.stringify(payload),
            redirect: "follow"
        };
        return fetchApi(`${getHost()}${url}`, requestOptions);
    };

    const fetchRandomAnime = () => post("/get_50_random_songs", {});

    const fetchAllSong = (parse: string) => post("/search_request", {
        anime_search_filter: { search: parse, partial_match: true },
        song_name_search_filter: { search: parse, partial_match: true },
        artist_search_filter: { search: parse, partial_match: true, group_granularity: 0, max_other_artist: 99 },
        composer_search_filter: { search: parse, partial_match: true, arrangement: true },
        and_logic: false,
        ignore_duplicate: false,
        opening_filter: true,
        ending_filter: true,
        insert_filter: true,
    });

    const fetchComposerById = (parse: number) => post("/composer_ids_request", {
        composer_ids: [parse],
        arrangement: true
    });

    const fetchArtistById = (parse: number) => post("/artist_ids_request", {
        artist_ids: [parse],
        group_granularity: 0,
        max_other_artist: 99
    });

    const fetchArtistComposerById = (parse: number) => Promise.all([fetchComposerById(parse), fetchArtistById(parse)])
        .then(([resultComposer, resultArtist]) => {
            const resultAll = resultComposer.concat(resultArtist);
            const resultUnique = resultAll.filter((obj: JsonSong, index: number, self: JsonSong[]) =>
                index === self.findIndex((o: JsonSong) => o.annSongId === obj.annSongId)
            );
            return resultUnique;
        });

    const fetchSongById = (parse: number) => post("/annId_request", {
        annId: parse,
        ignore_duplicate: false,
        opening_filter: true,
        ending_filter: true,
        insert_filter: true
    });

    const fetchSeasonSongs = (season: SeasonType, year: number) => post("/season_request", {
        ignore_duplicate: false,
        filters: {
            song_types: ["opening", "ending", "insert"],
            broadcasts: ["normal", "dub", "rebroadcast"],
            song_categories: ["standard", "other", "instrumental", "chanting", "character"],
            anime_types: ["tv", "movie", "ova", "ona", "special", "other"]
        },
        season: `${season} ${year}`
    });

    const fetchSongByListId = (annIds: number[]) => post("/ann_ids_request", {
        ignore_duplicate: false,
        ann_ids: annIds
    });

    return {
        fetchAllSong,
        fetchRandomAnime,
        fetchArtistComposerById,
        fetchComposerById,
        fetchArtistById,
        fetchSongById,
        fetchSeasonSongs,
        fetchSongByListId
    }
}

export default AniSongApi;