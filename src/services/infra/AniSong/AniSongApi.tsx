import { RequestError } from "../RequestError";
import type { iAniSongApi, JsonSong, SeasonType } from "./iAniSongApi";

const cache = new Map<string, { songs: JsonSong[]; expires: number }>();

export const AniSongApi = (signal?: AbortSignal): iAniSongApi => {
    const getHost = () => {
        if (window.location.hostname.includes("discordsays.com"))
            return 'https://' + window.location.hostname + "/anisong";
        return 'https://anisongdb.com/api';
    };

    const post = async (path: string, payload: object): Promise<JsonSong[]> => {
        const body = JSON.stringify(payload);
        const cacheable = path === "/search_request" || path === "/season_request";
        const key = path + body;
        const hit = cache.get(key);
        if (hit && hit.expires > Date.now()) return hit.songs;
        const response = await fetch(getHost() + path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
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
        signal?.throwIfAborted();
        if (cacheable && songs.length <= 3000) {
            cache.delete(key);
            if (cache.size >= 16) cache.delete(cache.keys().next().value!);
            cache.set(key, { songs, expires: Date.now() + 300_000 });
        }
        return songs;
    };

    const fetchRandomAnime = (count: number) => post("/get_n_random_songs", { n: count });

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

    const fetchBySongIds = (songIds: number[]) => post("/ann_song_ids_request", {
        ignore_duplicate: false,
        ann_song_ids: songIds
    });

    return {
        fetchAllSong,
        fetchRandomAnime,
        fetchArtistComposerById,
        fetchComposerById,
        fetchArtistById,
        fetchSongById,
        fetchSeasonSongs,
        fetchBySongIds
    }
}

export default AniSongApi;
