import type { ListenedType } from "./database/DexieDB";
import type { JsonSong } from "./infra/AniSong/iAniSongApi";
import type { Filters } from "./settings";

export const seasons = ["Winter", "Spring", "Summer", "Fall"] as const;
export const periods = ["Year", ...seasons, "Month", "Week", "Lifetime", "Custom"] as const;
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
export function recapRange(period: Period, year: number, from = "", to = "", locale = "en") {
    let start: Date, until: Date, label: string;
    if (period === "Lifetime") {
        start = new Date(1900, 0, 1);
        until = new Date(9999, 0, 1);
        label = "";
    } else if (period === "Month" || period === "Week") {
        const date = parseDay(period === "Month" ? from + "-01" : from);
        if (!date) return;
        start = date;
        if (period === "Week") start.setDate(start.getDate() - (start.getDay() + 6) % 7);
        until = new Date(start);
        if (period === "Month") until.setMonth(start.getMonth() + 1);
        else until.setDate(start.getDate() + 7);
        label = period === "Month" ? from : localDay(start);
    } else if (period === "Custom") {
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
    const dates = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" });
    const caption = dates.formatRange(start, new Date(until.getTime() - 1));
    return { start: start.toISOString(), until: until.toISOString(), label, caption };
}

export function countPlays(events: ListenedType[]) {
    const totals = new Map<number, { count: number; last: string; measured: number; estimated: number }>();
    for (const event of events) {
        const current = totals.get(event.id_rel) ?? { count: 0, last: event.date, measured: 0, estimated: 0 };
        current.count++;
        if (event.date > current.last) current.last = event.date;
        if (event.seconds == null) current.estimated++;
        else current.measured += event.seconds;
        totals.set(event.id_rel, current);
    }
    return totals;
}

export function recapRows(songs: JsonSong[], totals: ReturnType<typeof countPlays>, japanese = false) {
    return songs.map(song => {
        const { count, last, measured, estimated } = totals.get(song.annSongId)!;
        const duration = song.songLength > 0 ? song.songLength : 0;
        const anime = (japanese && song.animeJPName) || song.animeENName || song.animeJPName || "";
        return { song, anime, count, last, duration, estimated, seconds: measured + estimated * duration };
    });
}

type Row = ReturnType<typeof recapRows>[number];
type Order = Filters["recap"];
type Group = { key: string; label?: string; url?: string; rows: Row[]; offset: number };

function heading({ song, anime }: Row, order: "Anime" | "Artist" | "Composer") {
    if (order === "Anime") {
        const key = song.annId ? String(song.annId) : "title:" + anime;
        return { key, label: anime, url: song.annId ? "/anime/" + song.annId : undefined };
    }

    // Keep collaborations together so each song appears once in playback and exports.
    const people = (order === "Artist" ? song.artists : song.composers) ?? [];
    const credit = order === "Artist" ? song.songArtist : song.songComposer;
    const label = credit?.trim() || people.map(person => person.names?.[0]).filter(Boolean).join(", ");
    const ids = people.map(person => person.id).filter(Boolean);
    const key = ids.length ? "ids:" + ids.sort((a, b) => a - b).join(",") : "credit:" + label;
    const url = people.length === 1 && people[0].id ? "/artist/" + people[0].id : undefined;
    return { key, label, url };
}

export function recapGroups(rows: Row[], order: Order, reversed = false, locale = "en"): Group[] {
    const { compare } = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    const direction = reversed ? -1 : 1;
    const byName = (a: Row, b: Row) => compare(a.song.songName, b.song.songName) || a.song.annSongId - b.song.annSongId;
    if (order === "Anime" || order === "Artist" || order === "Composer") {
        const buckets = new Map<string, Group>();
        for (const row of rows) {
            const info = heading(row, order);
            if (!buckets.has(info.key)) buckets.set(info.key, { ...info, rows: [], offset: 0 });
            buckets.get(info.key)!.rows.push(row);
        }
        const groups = [...buckets.values()].sort((a, b) =>
            Number(!a.label) - Number(!b.label) || direction * (compare(a.label ?? "", b.label ?? "") || compare(a.key, b.key)));
        let offset = 0;
        for (const group of groups) {
            group.rows.sort(byName);
            group.offset = offset;
            offset += group.rows.length;
        }
        return groups;
    }

    const sorted = rows.slice().sort((a, b) => {
        let primary: number;
        switch (order) {
            case "Song name": primary = compare(a.song.songName, b.song.songName); break;
            case "Listening time": primary = b.seconds - a.seconds; break;
            case "Duration": primary = b.duration - a.duration; break;
            case "Last played": primary = b.last.localeCompare(a.last); break;
            default: primary = b.count - a.count;
        }
        return direction * primary || byName(a, b);
    });
    return [{ key: "all", rows: sorted, offset: 0 }];
}

export function sortRecap(rows: Row[], order: Order, reversed = false, locale = "en") {
    return recapGroups(rows, order, reversed, locale).flatMap(group => group.rows);
}

export function topTen(rows: Row[], locale = "en") {
    const { compare } = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    const top: Row[] = [];
    for (const row of rows) {
        if (top.length === 10 && row.count < top[9].count) continue;
        const index = top.findIndex(other => (other.count - row.count || compare(row.song.songName, other.song.songName)
            || row.song.annSongId - other.song.annSongId) < 0);
        if (index >= 0) top.splice(index, 0, row);
        else top.push(row);
        if (top.length > 10) top.pop();
    }
    return top;
}

export function formatTime(seconds: number) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor(seconds / 60) % 60;
    const s = Math.floor(seconds % 60);
    return h ? h + "h " + m + "m" : m ? m + "m " + s + "s" : s + "s";
}

export function entityRanking(rows: Row[], kind: "Artist" | "Composer" | "Anime") {
    const totals = new Map<string, { name: string; count: number }>();
    for (const row of rows) {
        const { song, count, anime } = row;
        const people = kind === "Artist" ? song.artists : song.composers;
        const credits = kind === "Anime" ? [[String(song.annId), anime] as const] :
            people?.length ? people.map(person => [String(person.id), person.names[0]] as const) :
                [[heading(row, kind).key, heading(row, kind).label] as const];
        for (const [id, name] of new Map(credits)) {
            if (!name) continue;
            totals.set(id, { name, count: (totals.get(id)?.count ?? 0) + count });
        }
    }
    return [...totals.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function previousDates(start: string, until: string, period: Period) {
    if (period === "Lifetime") return;
    const first = new Date(start);
    const last = new Date(start);
    last.setDate(last.getDate() - 1);
    if (period === "Week" || period === "Custom") {
        const days = Math.round((Date.parse(until) - Date.parse(start)) / 86400000);
        first.setDate(first.getDate() - days);
    } else first.setMonth(first.getMonth() - (period === "Year" ? 12 : period === "Month" ? 1 : 3));
    if (first.getFullYear() < 1900) return;
    return { from: localDay(first), to: localDay(last) };
}

export function recapCSV(rows: Row[]) {
    const cell = (text: string) => {
        const safe = /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
        return '"' + safe.replaceAll('"', '""') + '"';
    };
    return ["annSongId,song,artist,anime,plays,seconds,estimated_plays,last_utc",
        ...rows.map(row => [row.song.annSongId, cell(row.song.songName), cell(row.song.songArtist ?? ""),
            cell(row.anime), row.count, row.seconds.toFixed(2), row.estimated, cell(row.last)].join(","))
    ].join("\r\n");
}
