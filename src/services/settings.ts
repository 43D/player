export type Quality = "AQ" | "MQ" | "HQ";
export type Server = "ANW" | "ANE" | "EU1";

export interface ConfigData {
    theme: "dark" | "light" | "system";
    volume: number;
    stremingQuality: Quality;
    server: Server;
    loop: boolean;
    muted: boolean;
    autoplay: boolean;
    lastPlayedSongId: number | null;
    disableTitles: boolean;
    disableDiscovery: boolean;
    secondsMode: "total" | "remaining";
}

const servers: Record<string, Server> = { NA1: "ANW", NA2: "ANE", EU1: "EU1" };
const qualities: Record<string, Quality> = { "0": "AQ", "480": "MQ", "720": "HQ" };

function parse(raw: string | null): Record<string, unknown> {
    try {
        const value = JSON.parse(raw ?? "null");
        if (value && typeof value === "object" && !Array.isArray(value)) return value;
    } catch {
        // A damaged preference must not prevent startup.
    }
    return {};
}

export function readConfig(raw: string | null, legacy: string | null): ConfigData {
    const now = parse(raw);
    const old = parse(legacy);
    const theme = now.theme ?? old.theme;
    const volume = typeof now.volume === "number" ? now.volume :
        typeof old.volume === "number" ? old.volume * 100 : 50;
    const server = String(old.server);
    const quality = String(old.streaming);
    return {
        theme: theme === "light" || theme === "system" ? theme : "dark",
        volume: Math.round(Math.max(0, Math.min(100, volume))),
        server: now.server === "ANW" || now.server === "EU1" || now.server === "ANE"
            ? now.server : Object.hasOwn(servers, server) ? servers[server] : "ANE",
        stremingQuality: now.stremingQuality === "MQ" || now.stremingQuality === "HQ" || now.stremingQuality === "AQ"
            ? now.stremingQuality : Object.hasOwn(qualities, quality) ? qualities[quality] : "AQ",
        loop: (now.loop ?? old.loop) === true,
        muted: now.muted === true,
        autoplay: now.autoplay === true,
        lastPlayedSongId: Number.isSafeInteger(now.lastPlayedSongId) ? Number(now.lastPlayedSongId) : null,
        disableTitles: now.disableTitles === true,
        disableDiscovery: now.disableDiscovery === true,
        secondsMode: now.secondsMode === "remaining" ? "remaining" : "total",
    };
}
