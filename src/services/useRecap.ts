import { db, library } from "./database/useDexieDB";
import { countPlays, recapRows, type recapRange } from "./recap";
import { useResource } from "./resources";

async function loadRecap(start: string, until: string) {
    const events = await db.listened.where("date").between(start, until, true, false).toArray();
    const totals = countPlays(events);
    const songs = await library.getSongsByIds([...totals.keys()]);
    const rows = recapRows(songs, totals);
    return {
        rows,
        plays: events.length,
        missing: totals.size - rows.length,
        seconds: rows.reduce((total, row) => total + row.seconds, 0),
    };
}

export function useRecap(range: ReturnType<typeof recapRange>) {
    const start = range?.start;
    const until = range?.until;
    return useResource(start && until ? start + "/" + until : null,
        () => loadRecap(start!, until!), true);
}
