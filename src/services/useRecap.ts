import { useConfig } from "./preferences";
import { db, library } from "./database/useDexieDB";
import { countPlays, recapRows, type recapRange } from "./recap";
import { useResource } from "./resources";

async function loadRecap(start: string, until: string, details: boolean, japanese: boolean, signal: AbortSignal) {
    // Broad ranges can span most of the database. Reading by primary key avoids an index lookup per play.
    const broad = Date.parse(until) - Date.parse(start) >= 180 * 86400000;
    const range = db.listened.where("date").between(start, until, true, false);
    // A brand new year should not require loading the complete history.
    const hasPlays = !broad || !!await range.clone().first();
    signal.throwIfAborted();
    const events = !hasPlays ? [] : broad
        ? (await db.listened.toArray()).filter(event => event.date >= start && event.date < until)
        : await range.toArray();
    signal.throwIfAborted();
    if (details && broad) events.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    const totals = countPlays(events);
    const songs = await library.getSongsByIds([...totals.keys()]);
    const rows = recapRows(songs, totals, japanese);
    return {
        rows,
        events: details ? events : [],
        playlistCounts: details ? await library.getListenedPlaylistCountsByPeriod(new Date(start), new Date(Date.parse(until) - 1)) : {},
        plays: events.length,
        missing: totals.size - rows.length,
        estimated: rows.reduce((total, row) => total + row.estimated, 0),
        seconds: rows.reduce((total, row) => total + row.seconds, 0),
    };
}

export function useRecap(range: ReturnType<typeof recapRange>, details = false) {
    const { japaneseTitles } = useConfig();
    const start = range?.start;
    const until = range?.until;
    return useResource(start && until ? start + "/" + until + "/" + japaneseTitles : null,
        signal => loadRecap(start!, until!, details, japaneseTitles, signal), true);
}
