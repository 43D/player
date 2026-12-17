import type { ListenedType } from "./database/DexieDB";
import type { JsonSong } from "./infra/AniSong/iAniSongApi";
import type { Filters } from "./settings";

export const seasons = ["Winter", "Spring", "Summer", "Fall"] as const;
export const periods = ["Year", ...seasons, "Custom"] as const;
export type Period = typeof periods[number];

export function localDay(date: Date) {
    const pad = (value: number) => String(value).padStart(2, "0");
    return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}

function parseDay(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (year >= 1900 && year <= 9998 && localDay(date) === value) return date;
}

// User input is inclusive in local calendar days. IndexedDB stores UTC timestamps.
export function recapRange(period: Period, year: number, from = "", to = "") {
    let start: Date, until: Date, label: string;
    if (period === "Custom") {
        const first = parseDay(from);
        const last = parseDay(to);
        if (!first || !last || first > last) return;
        start = first;
        until = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
        label = from === to ? from : from + " – " + to;
    } else {
        if (!Number.isInteger(year) || year < 1900 || year > 9998) return;
        const month = period === "Year" ? 0 : 3 * seasons.indexOf(period);
        start = new Date(year, month, 1);
        until = new Date(year, month + (period === "Year" ? 12 : 3), 1);
        label = period === "Year" ? String(year) : period + " " + year;
    }
    const dates = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });
    const caption = dates.formatRange(start, new Date(until.getTime() - 1));
    return { start: start.toISOString(), until: until.toISOString(), label, caption };
}

export function countPlays(events: ListenedType[]) {
    const totals = new Map<number, { count: number; last: string }>();
    for (const event of events) {
        const current = totals.get(event.id_rel);
        if (!current) totals.set(event.id_rel, { count: 1, last: event.date });
        else {
            current.count++;
            if (event.date > current.last) current.last = event.date;
        }
    }
    return totals;
}

export function recapRows(songs: JsonSong[], totals: ReturnType<typeof countPlays>) {
    return songs.map(song => {
        const { count, last } = totals.get(song.annSongId)!;
        const duration = song.songLength > 0 ? song.songLength : 0;
        const anime = song.animeENName || song.animeJPName || "";
        return { song, anime, count, last, duration, seconds: count * duration };
    });
}

type Row = ReturnType<typeof recapRows>[number];
const alphabetical = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function sortRecap(rows: Row[], order: Filters["recap"], reversed = false) {
    return rows.slice().sort((a, b) => {
        const name = alphabetical.compare(a.song.songName, b.song.songName);
        let primary: number;
        switch (order) {
            case "Anime": primary = alphabetical.compare(a.anime, b.anime); break;
            case "Song name": primary = name; break;
            case "Listening time": primary = b.seconds - a.seconds; break;
            case "Duration": primary = b.duration - a.duration; break;
            case "Last played": primary = b.last.localeCompare(a.last); break;
            default: primary = b.count - a.count;
        }
        return (reversed ? -primary : primary) || name || a.song.annSongId - b.song.annSongId;
    });
}

export function topTen(rows: Row[]) {
    return sortRecap(rows, "Most played").slice(0, 10);
}

export function formatTime(seconds: number) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor(seconds / 60) % 60;
    const s = Math.floor(seconds % 60);
    return h ? h + "h " + m + "m" : m ? m + "m " + s + "s" : s + "s";
}
