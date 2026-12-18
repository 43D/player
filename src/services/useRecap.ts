import { ensureHistory } from "./database/history";
import { useConfig } from "./preferences";
import { db, library } from "./database/useDexieDB";
import { countPlays, localDay, recapRows, type recapRange } from "./recap";
import { useResource } from "./resources";

async function loadRecap(start: string, until: string, details: boolean, japanese: boolean, signal: AbortSignal) {
    const days = await db.daily.where("day").between(localDay(new Date(start)), localDay(new Date(until))).toArray();
    signal.throwIfAborted();
    const totals = countPlays([]);
    for (const day of days) for (const [key, value] of Object.entries(day.songs)) {
        const prior = totals.get(+key);
        if (!prior) totals.set(+key, { ...value });
        else {
            prior.count += value.count;
            prior.last = value.last;
            prior.measured += value.measured;
            prior.estimated += value.estimated;
        }
    }
    const songs = await library.getSongsByIds([...totals.keys()]);
    const rows = recapRows(songs, totals, japanese);
    return {
        rows,
        start, until, days,
        playlistCounts: details ? await library.getListenedPlaylistCountsByPeriod(new Date(start), new Date(Date.parse(until) - 1)) : {},
        plays: days.reduce((sum, day) => sum + day.count, 0),
        missing: totals.size - rows.length,
        estimated: rows.reduce((total, row) => total + row.estimated, 0),
        seconds: rows.reduce((total, row) => total + row.seconds, 0),
    };
}

export function useRecap(range: ReturnType<typeof recapRange>, details = false) {
    const { japaneseTitles } = useConfig();
    const start = range?.start;
    const until = range?.until;
    const ready = useResource(start && until ? "history" : null, async () => { await ensureHistory(); return true; });
    const result = useResource(ready.data && start && until ? start + "/" + until + "/" + japaneseTitles : null,
        signal => loadRecap(start!, until!, details, japaneseTitles, signal), true);
    return ready.data ? result : { ...result, error: ready.error, loading: ready.loading, retry: ready.retry };
}
