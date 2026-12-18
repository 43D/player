import type { JsonSong } from "./infra/AniSong/iAniSongApi";
import type { recapRows } from "./recap";

export const discoveryLimit = 50;

function credits(song: JsonSong) {
    const keys = new Set<string>();
    if (song.annId) keys.add("anime/" + song.annId);
    for (const person of [...song.artists, ...song.composers]) {
        if (person.id) keys.add("artist/" + person.id);
    }
    if (!song.artists.length && song.songArtist) keys.add("name/" + song.songArtist.toLowerCase());
    return keys;
}

export function recommend(candidates: JsonSong[], history: ReturnType<typeof recapRows>, hidePlayed: boolean, personal: boolean) {
    const plays = new Map(history.map(row => [row.song.annSongId, row.count]));
    const weights = new Map<string, number>();
    if (personal) for (const row of history) for (const key of credits(row.song)) {
        weights.set(key, (weights.get(key) ?? 0) + row.count);
    }
    const songs = candidates.filter(song => !hidePlayed || !plays.has(song.annSongId));
    if (!weights.size) return songs.slice(0, discoveryLimit);
    return songs.map(song => ({
        song, score: [...credits(song)].reduce((sum, key) => sum + (weights.get(key) ?? 0), 0),
    })).sort((a, b) => b.score - a.score).slice(0, discoveryLimit).map(row => row.song);
}
