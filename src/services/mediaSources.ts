import type { Quality, Server } from "./settings";
import type { JsonSong } from "./infra/AniSong/iAniSongApi";

const hosts = {
    ANE: ["naedist.animemusicquiz.com", "american2"],
    ANW: ["nawdist.animemusicquiz.com", "american"],
    EU1: ["eudist.animemusicquiz.com", "europe"],
};

export type MediaSource = { url: string; video: boolean; quality: Quality; server: Server };

export function fileName(raw: unknown) {
    if (typeof raw !== "string") return;
    const name = raw.trim().split(/[?#]/)[0].split("/").filter(Boolean).at(-1);
    if (name && /^[\w-]+\.(mp3|webm|mp4|ogg|m4a|opus)$/i.test(name)) return name;
}

// Playback may fall back to video. Offline downloads must use a dedicated audio file.
export function audioFileName(raw: unknown) {
    const name = fileName(raw);
    return name && /\.(mp3|ogg|m4a|opus)$/i.test(name) ? name : undefined;
}

function sourceURL(name: string, server: Server, hostname: string) {
    const [domain, path] = hosts[server];
    const base = hostname.endsWith(".discordsays.com") ? hostname + "/" + path : domain;
    return "https://" + base + "/" + name;
}

export function offlineAudioURL(song: Pick<JsonSong, "audio">, server: Server, hostname: string) {
    const name = audioFileName(song.audio);
    return name && sourceURL(name, server, hostname);
}

export function mediaSources(song: Pick<JsonSong, "audio" | "MQ" | "HQ">, quality: Quality,
    server: Server, hostname: string): MediaSource[] {
    const order: Quality[] = quality === "AQ" ? ["AQ", "MQ", "HQ"] :
        quality === "MQ" ? ["MQ", "HQ", "AQ"] : ["HQ", "MQ", "AQ"];
    const result: MediaSource[] = [];
    const servers = new Set<Server>([server, "ANE", "ANW", "EU1"]);
    for (const key of order) {
        const name = fileName(key === "AQ" ? song.audio : song[key]);
        if (!name) continue;
        for (const host of servers) {
            const url = sourceURL(name, host, hostname);
            if (!result.some(src => src.url === url)) result.push({ url, video: key !== "AQ", quality: key, server: host });
        }
    }
    return result;
}

export function secondToTimer(value: number) {
    const seconds = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}
