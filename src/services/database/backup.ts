import type { PlaylistType } from "./DexieDB";
import type { JsonSong, Person } from "../infra/AniSong/iAniSongApi";
import { fileName } from "../mediaSources.ts";

export type Backup = { playlist: PlaylistType; songs: JsonSong[] };
export type ImportMode = "create" | "merge" | "replace";

export function coverUrl(input: string) {
    const value = input.trim();
    if (!value) return "";
    if (!URL.canParse(value) || new URL(value).protocol !== "https:") {
        throw new Error("Use an HTTPS image URL or leave the cover blank.");
    }
    return value;
}

function record(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

function people(value: unknown, depth = 0): Person[] {
    if (!Array.isArray(value) || depth > 2) return [];
    return value.flatMap(person => {
        if (!record(person) || !Array.isArray(person.names) || !Number.isSafeInteger(person.id)) return [];
        return [{
            id: Number(person.id),
            names: person.names.filter((name): name is string => typeof name === "string"),
            members: people(person.members, depth + 1),
        }];
    });
}

function positiveId(value: unknown) {
    return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function readSong(input: unknown): JsonSong {
    if (!record(input)) throw new Error("Invalid song.");
    const annSongId = positiveId(input.annSongId);
    const annId = positiveId(input.annId);
    if (!annSongId || !annId || typeof input.songName !== "string" || !input.songName.trim()) {
        throw new Error("Invalid song ID or title.");
    }
    const links = record(input.linked_ids) ? input.linked_ids : {};
    const audio = fileName(input.audio) ?? null;
    const HQ = fileName(input.HQ) ?? null;
    const MQ = fileName(input.MQ) ?? null;
    if (!audio && !HQ && !MQ) throw new Error("Missing media for " + input.songName);
    const field = (name: string) => typeof input[name] === "string" ? input[name] : "";
    return {
        annSongId, annId, audio, HQ, MQ,
        songName: input.songName, songArtist: field("songArtist"), songType: field("songType"),
        animeENName: field("animeENName"), animeJPName: field("animeJPName"),
        animeVintage: field("animeVintage"), animeType: field("animeType"),
        amqSongId: positiveId(input.amqSongId) ?? undefined,
        animeCategory: field("animeCategory"), songCategory: field("songCategory"),
        songComposer: field("songComposer"), songArranger: field("songArranger"),
        songDifficulty: typeof input.songDifficulty === "number" ? input.songDifficulty : undefined,
        isRebroadcast: typeof input.isRebroadcast === "boolean" ? input.isRebroadcast : undefined,
        songLength: typeof input.songLength === "number" && input.songLength > 0 ? input.songLength : 0,
        artists: people(input.artists), composers: people(input.composers), arrangers: people(input.arrangers),
        linked_ids: {
            myanimelist: positiveId(links.myanimelist), anidb: positiveId(links.anidb),
            kitsu: positiveId(links.kitsu), anilist: positiveId(links.anilist),
        },
    };
}

export function parseBackup(text: string): Backup {
    const data: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
    if (!record(data) || !record(data.playlist) || !Array.isArray(data.songs)) throw new Error("Invalid playlist backup.");
    const { title, thumbnail, songsCollections } = data.playlist;
    if (typeof title !== "string" || !title.trim()) throw new Error("The playlist needs a title.");
    const songs = new Map(data.songs.map(readSong).map(song => [song.annSongId, song]));
    const ids = songsCollections === undefined ? [...songs.keys()] : songsCollections;
    if (!Array.isArray(ids) || ids.some(id => !positiveId(id) || !songs.has(id)) || new Set(ids).size !== songs.size) {
        throw new Error("The songs and playlist IDs do not match.");
    }
    const order: number[] = [...new Set<number>(ids)];
    return {
        playlist: { title: title.trim(), thumbnail: typeof thumbnail === "string" ? coverUrl(thumbnail) : "", songsCollections: order },
        songs: order.map(id => songs.get(id)!),
    };
}

export const titleKey = (title: string) => title.trim().toLowerCase();

export function importPlan(backup: PlaylistType, existing: PlaylistType[], mode: ImportMode, targetId?: number) {
    const titles = new Set(existing.map(item => titleKey(item.title)));
    if (mode === "create") {
        let title = backup.title;
        for (let i = 2; titles.has(titleKey(title)); i++) title = backup.title + " (" + i + ")";
        return { title, thumbnail: backup.thumbnail, songsCollections: backup.songsCollections };
    }
    const target = existing.find(item => item.id === targetId && titleKey(item.title) === titleKey(backup.title));
    if (!target) throw new Error("The selected playlist changed. Please select it again.");
    if (mode === "replace") return { ...backup, id: target.id };
    return { ...target, songsCollections: [...new Set([...target.songsCollections, ...backup.songsCollections])] };
}
