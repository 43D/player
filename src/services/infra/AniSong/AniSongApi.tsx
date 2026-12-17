import { RequestError } from "../RequestError";
import type { iAniSongApi, JsonSong, SeasonType } from "./iAniSongApi";

export const AniSongApi = (): iAniSongApi => {
    const getHost = () => {
        if (window.location.hostname.includes("discordsays.com"))
            return 'https://' + window.location.hostname + "/anisong";
        return 'https://anisongdb.com/api';
    };

    const post = async (path: string, payload: object): Promise<JsonSong[]> => {
        const response = await fetch(getHost() + path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) throw new RequestError("databaseDown");
        const songs: JsonSong[] = await response.json();
        if (!Array.isArray(songs) || songs.some(song => !Number.isSafeInteger(song?.annSongId)
            || song.annSongId <= 0 || typeof song.songName !== "string")) {
            throw new RequestError("invalidList");
        }
        for (const song of songs) {
            song.artists ??= [];
            song.arrangers ??= [];
            song.composers ??= [];
            song.songArtist ??= "";
            song.animeENName ??= "";
            song.animeJPName ??= "";
        }
        return songs;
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
        .then(([composed, performed]) => {
            const songs = new Map<number, JsonSong>();
            for (const song of [...composed, ...performed]) songs.set(song.annSongId, song);
            return [...songs.values()];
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
