import type { JsonSong } from "./infra/AniSong/iAniSongApi";

export const fields = ["Anime", "Song name", "Artist", "Composer"] as const;
export const choices = ["songKind", "Year", "season", "animeFormat"] as const;
export type Criteria = Partial<Record<typeof fields[number] | typeof choices[number], string>>;

export function attributes(song: JsonSong) {
    return {
        songKind: song.songType?.split(" ")[0] || "",
        Year: song.animeVintage?.match(/\b\d{4}\b/)?.[0] ?? "",
        season: song.animeVintage?.match(/Winter|Spring|Summer|Fall/i)?.[0] ?? "",
        animeFormat: song.animeType || "",
    };
}

function normalize(text: string) {
    return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function matches(song: JsonSong, criteria: Criteria) {
    const info = attributes(song);
    if (!choices.every(key => !criteria[key] || info[key] === criteria[key])) return false;
    return fields.every(key => {
        const term = normalize(criteria[key]?.trim() ?? "");
        if (!term) return true;
        if (key === "Anime") return [song.animeENName, song.animeJPName].some(name => normalize(name || "").includes(term));
        if (key === "Song name") return normalize(song.songName).includes(term);
        const people = key === "Artist" ? song.artists : song.composers;
        const credit = key === "Artist" ? song.songArtist : song.songComposer;
        return [credit, ...people.flatMap(person => person.names)].some(name => normalize(name ?? "").includes(term));
    });
}
