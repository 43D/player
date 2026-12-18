import { localDay } from "../recap";
import { db } from "./useDexieDB";
import type { Daily, ListenedType } from "./DexieDB";

function add(day: Daily | undefined, row: ListenedType, date: Date): Daily {
    const entry: Daily = day ?? { day: localDay(date), count: 0, hours: Array(24).fill(0), songs: {} };
    entry.count++;
    entry.hours[date.getHours()]++;
    const song = entry.songs[row.id_rel] ??= { count: 0, last: row.date, measured: 0, estimated: 0 };
    song.count++;
    if (song.last < row.date) song.last = row.date;
    if (row.seconds == null) song.estimated++;
    else song.measured += row.seconds;
    return entry;
}

// The cache is derived from the original UTC events. Rebuild on first use or time zone change.
const marker = "!" + Intl.DateTimeFormat().resolvedOptions().timeZone;

export async function rebuildHistory() {
    const days = new Map<string, Daily>();
    let cursor = 0;
    let count = 0;
    for (;;) {
        const rows = await db.listened.where(":id").above(cursor).limit(5000).toArray();
        if (!rows.length) break;
        for (const row of rows) {
            const date = new Date(row.date);
            const day = localDay(date);
            days.set(day, add(days.get(day), row, date));
        }
        count += rows.length;
        cursor = rows.at(-1)!.id!;
    }
    await db.daily.clear();
    await db.daily.bulkPut([...days.values()]);
    await db.daily.put({ day: marker, count, hours: [], songs: {} });
}

async function checkHistory() {
    const meta = await db.daily.get(marker);
    if (!meta || meta.count !== await db.listened.count()) await rebuildHistory();
}

export function ensureHistory() {
    return db.transaction("rw", db.listened, db.daily, checkHistory);
}

export function recordListen(id_rel: number) {
    const date = new Date();
    const row = { id_rel, date: date.toISOString(), seconds: 0 };
    return db.transaction("rw", db.listened, db.daily, async () => {
        await checkHistory();
        const id = await db.listened.add(row);
        await db.daily.put(add(await db.daily.get(localDay(date)), row, date));
        const meta = (await db.daily.get(marker))!;
        await db.daily.update(marker, { count: meta.count + 1 });
        return id;
    });
}

export function recordProgress(id: number, seconds: number) {
    return db.transaction("rw", db.listened, db.daily, async () => {
        const row = await db.listened.get(id);
        if (!row || seconds <= (row.seconds ?? 0)) return;
        const day = await db.daily.get(localDay(new Date(row.date)));
        await db.listened.update(id, { seconds });
        if (!day?.songs[row.id_rel]) return rebuildHistory();
        day.songs[row.id_rel].measured += seconds - (row.seconds ?? 0);
        await db.daily.put(day);
    });
}

export function deleteListen(id: number) {
    return db.transaction("rw", db.listened, db.daily, async () => {
        const row = await db.listened.get(id);
        if (!row) return;
        await db.listened.delete(id);
        const start = new Date(row.date);
        start.setHours(0, 0, 0, 0);
        const until = new Date(start);
        until.setDate(start.getDate() + 1);
        const rows = await db.listened.where("date").between(start.toISOString(), until.toISOString()).toArray();
        const key = localDay(start);
        if (!rows.length) await db.daily.delete(key);
        else {
            let day: Daily | undefined;
            for (const item of rows) day = add(day, item, new Date(item.date));
            await db.daily.put(day!);
        }
        await db.daily.update(marker, { count: await db.listened.count() });
    });
}
