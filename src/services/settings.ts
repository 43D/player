import { defaultDownloadLimit, validDownloadLimit } from "./database/downloadPolicy.ts";

export type Quality = "AQ" | "MQ" | "HQ";
export type Server = "ANW" | "ANE" | "EU1";

export const accents = ["Green", "Blue", "Violet", "Rose", "Amber", "Teal"] as const;
const songGroups = ["All", "Song Name", "Anime Name", "Artist Name", "Composer", "Arranger"] as const;
export const filters = {
    anime: ["All", "Song Name", "Type", "Artist Name", "Composer", "Arranger"],
    artist: songGroups,
    role: ["All", "Artist", "Composer", "Arranger"],
    playlist: songGroups,
    search: songGroups,
    season: songGroups,
    recap: ["Most played", "Anime", "Artist", "Composer", "Song name", "Listening time", "Duration", "Last played"],
} as const;

export type Filters = { [K in keyof typeof filters]: (typeof filters)[K][number] };
export const defaults: Filters = {
    anime: "Type", season: "Anime Name", artist: "All", role: "All",
    search: "All", playlist: "All", recap: "Most played",
};

function readFilters(raw: unknown): Filters {
    const saved = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    const result = { ...defaults };
    for (const name of Object.keys(filters) as (keyof Filters)[]) {
        if (filters[name].some(option => option === saved[name])) Object.assign(result, { [name]: saved[name] });
    }
    return result;
}

export const languages = ["en", "pt", "es"] as const;
export type Language = typeof languages[number];

export function detectLanguage(preferred: readonly string[]): Language {
    for (const tag of preferred) {
        const code = tag.toLowerCase().split(/[-_]/)[0];
        const match = languages.find(language => language === code);
        if (match) return match;
    }
    return "en";
}

export const sections = ["discovery", "myPlaylists", "recap"] as const;
export type Section = typeof sections[number];
export const shortcutDefaults = [" ", "m", "arrowup", "arrowdown", "arrowleft", "arrowright", ",", ".", "v", "p", "f", "q", "l", "s", "z", "x", "c", "e", "r", "t"] as const;

function shortcuts(saved: unknown) {
    const result: Record<string, string> = {};
    if (saved && typeof saved === "object") {
        for (const [key, value] of Object.entries(saved)) {
            if (shortcutDefaults.some(k => k === key) && typeof value === "string" &&
                /^[a-z0-9]$/.test(value) && !shortcutDefaults.some(k => k === value) && !Object.values(result).includes(value)) {
                result[key] = value;
            }
        }
    }
    return result;
}

export interface ConfigData {
    homeOrder: Section[];
    hiddenSections: Section[];
    discoveryCount: number;
    japaneseTitles: boolean;
    playerAnime: "auto" | "always" | "never";
    automaticLanguage: boolean;
    shortcuts: Record<string, string>;
    searches: string[];
    savedQueries: string[];
    personalize: boolean;
    hidePlayed: boolean;
    language: Language;
    accent: (typeof accents)[number];
    filters: Filters;
    theme: "dark" | "light" | "system";
    volume: number;
    stremingQuality: Quality;
    server: Server;
    loop: boolean;
    repeatOne: boolean;
    position: number;
    muted: boolean;
    skipMissing: boolean;
    reconnect: boolean;
    offlineMedia: boolean;
    automaticLimitMiB: number;
    privateListening: boolean;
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

export function readConfig(raw: string | null, legacy: string | null, preferred: readonly string[] = []): ConfigData {
    const now = parse(raw);
    const old = parse(legacy);
    const theme = now.theme ?? old.theme;
    const volume = typeof now.volume === "number" ? now.volume :
        typeof old.volume === "number" ? old.volume * 100 : 50;
    const server = String(old.server);
    const quality = String(old.streaming);
    const order: Section[] = Array.isArray(now.homeOrder) ? now.homeOrder.filter(key => sections.some(k => k === key)) : [];
    return {
        homeOrder: [...new Set([...order, ...sections])],
        hiddenSections: sections.filter(key => Array.isArray(now.hiddenSections) && now.hiddenSections.includes(key)),
        discoveryCount: Number.isInteger(now.discoveryCount) ? Math.min(50, Math.max(1, Number(now.discoveryCount))) : 7,
        japaneseTitles: now.japaneseTitles === true,
        playerAnime: now.playerAnime === "always" || now.playerAnime === "never" ? now.playerAnime : "auto",
        automaticLanguage: now.automaticLanguage === true,
        shortcuts: shortcuts(now.shortcuts),
        personalize: now.personalize === true,
        hidePlayed: now.hidePlayed === true,
        savedQueries: Array.isArray(now.savedQueries) ? now.savedQueries.filter(s => typeof s === "string"
            && /^\/search\/[^/?#]+(?:\?[^#]*)?$/.test(s)) : [],
        searches: Array.isArray(now.searches) ? now.searches.filter(s => typeof s === "string").slice(0, 10) : [],
        language: now.automaticLanguage && preferred.length ? detectLanguage(preferred) : languages.find(language => language === now.language) ?? detectLanguage(preferred),
        accent: accents.find(color => color === now.accent) ?? "Green",
        filters: readFilters(now.filters),
        theme: theme === "light" || theme === "system" ? theme : "dark",
        volume: Math.round(Math.max(0, Math.min(100, volume))),
        server: now.server === "ANW" || now.server === "EU1" || now.server === "ANE"
            ? now.server : Object.hasOwn(servers, server) ? servers[server] : "ANE",
        stremingQuality: now.stremingQuality === "MQ" || now.stremingQuality === "HQ" || now.stremingQuality === "AQ"
            ? now.stremingQuality : Object.hasOwn(qualities, quality) ? qualities[quality] : "AQ",
        repeatOne: now.repeatOne === true,
        position: typeof now.position === "number" && Number.isFinite(now.position) ? Math.max(0, now.position) : 0,
        loop: (now.loop ?? old.loop) === true,
        muted: now.muted === true,
        skipMissing: now.skipMissing !== false,
        reconnect: now.reconnect === true,
        offlineMedia: now.offlineMedia === true,
        automaticLimitMiB: validDownloadLimit(now.automaticLimitMiB) ? now.automaticLimitMiB : defaultDownloadLimit,
        privateListening: now.privateListening === true,
        autoplay: now.autoplay === true,
        lastPlayedSongId: Number.isSafeInteger(now.lastPlayedSongId) ? Number(now.lastPlayedSongId) : null,
        disableTitles: now.disableTitles === true,
        disableDiscovery: now.disableDiscovery === true,
        secondsMode: now.secondsMode === "remaining" ? "remaining" : "total",
    };
}
