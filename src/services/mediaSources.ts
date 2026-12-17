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
            const [domain, path] = hosts[host];
            const base = hostname.endsWith(".discordsays.com") ? hostname + "/" + path : domain;
            const url = "https://" + base + "/" + name;
            if (!result.some(src => src.url === url)) result.push({ url, video: key !== "AQ", quality: key, server: host });
        }
    }
    return result;
}

export function secondToTimer(value: number) {
    const seconds = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}
