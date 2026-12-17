import { useState } from "react";
import { db, library } from "../../services/database/useDexieDB";
import { countPlays, formatTime, localDay, periods, recapRange, recapRows, sortRecap, type Period } from "../../services/recap";
import { usePageFilter } from "../../services/preferences";
import { filters } from "../../services/settings";
import { useResource } from "../../services/resources";
import PageHeader from "../PageHeader";
import RequestStatus from "../RequestStatus";
import SongCardList from "../card/SongCardList";
import CreatePlaylistButton from "../playlist/CreatePlaylistButton";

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

export default function RecapIndex() {
    const [today] = useState(() => new Date());
    const [period, setPeriod] = useState<Period>("Year");
    const [year, setYear] = useState(String(today.getFullYear()));
    const [from, setFrom] = useState(today.getFullYear() + "-01-01");
    const [to, setTo] = useState(localDay(today));
    const [order, setOrder] = usePageFilter("recap");
    const [reverseOrder, setReverseOrder] = useState<typeof order>();
    const reversed = reverseOrder === order;
    const range = recapRange(period, Number(year), from, to);
    const start = range?.start;
    const until = range?.until;
    const query = useResource(start && until ? start + "/" + until : null,
        () => loadRecap(start!, until!), true);
    const summary = query.data;
    const rows = sortRecap(summary?.rows ?? [], order, reversed);
    const songs = rows.map(row => row.song);
    const ascending = (order === "Anime" || order === "Song name") !== reversed;
    const title = range ? "Recap · " + range.label : "Recap";

    return <>
        <PageHeader title={title} subtitle={period === "Custom" ? undefined : range?.caption} songs={songs}>
            <CreatePlaylistButton label="Create playlist" source={{ title, ids: songs.map(song => song.annSongId) }} />
        </PageHeader>
        <div className="recap-period">
            <div className="section-tabs" role="group" aria-label="Recap period">
                {periods.map(value => <button key={value} aria-pressed={period === value}
                    onClick={() => setPeriod(value)}>{value}</button>)}
            </div>
            {period === "Custom" ? <div className="d-flex flex-wrap gap-2">
                <label className="small">From<input type="date" className="form-control form-control-sm" value={from}
                    onChange={event => setFrom(event.target.value)} /></label>
                <label className="small">Through<input type="date" className="form-control form-control-sm" value={to}
                    onChange={event => setTo(event.target.value)} /></label>
            </div> : <input type="number" className="form-control form-control-sm" aria-label="Recap year"
                min={1900} max={9998} value={year} onChange={event => setYear(event.target.value)} />}
        </div>
        {!range && <p role="alert" className="text-danger">{period === "Custom"
            ? "Choose a start date and an end date on or after it." : "Enter a year between 1900 and 9998."}</p>}
        <RequestStatus query={query} />
        {summary && <>
            <dl className="recap-stats">
                <div><dt>Plays</dt><dd>{summary.plays}</dd></div>
                <div><dt>Songs</dt><dd>{summary.rows.length + summary.missing}</dd></div>
                <div><dt>Estimated time</dt><dd>{formatTime(summary.seconds)}</dd></div>
            </dl>
            {summary.plays === 0 ? <p className="text-body-secondary">No plays recorded on this device for this period.</p> :
                <p className="small text-body-secondary">Based on local play dates. Estimated time counts the full duration of each play when known.</p>}
            {summary.missing > 0 && <p className="alert alert-warning">{summary.missing} unavailable songs excluded from the list and playlist.</p>}
            {rows.length > 0 && <>
                <div className="filter-row mb-3" role="group" aria-label="Sort by">
                    <span>Sort by</span>
                    {filters.recap.map(key => <button className="filter-chip" key={key} aria-pressed={order === key}
                        onClick={() => { setOrder(key); setReverseOrder(undefined); }}>{key}</button>)}
                    <button className="btn btn-sm btn-outline-secondary" aria-label="Reverse order"
                        title={ascending ? "Ascending" : "Descending"} onClick={() => setReverseOrder(reversed ? undefined : order)}>
                        <i aria-hidden="true" className={ascending ? "bi bi-sort-up" : "bi bi-sort-down"} />
                    </button>
                </div>
                <SongCardList songList={songs} details={index => {
                    const row = rows[index];
                    const value = row.count + (row.count === 1 ? " play" : " plays");
                    const time = row.duration ? formatTime(row.seconds) : "";
                    const last = order === "Last played" ? new Date(row.last).toLocaleString() : "";
                    return ["#" + (index + 1), value, time, last, row.anime].filter(Boolean).join(" · ");
                }} />
            </>}
        </>}
    </>;
}
