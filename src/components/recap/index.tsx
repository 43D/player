import Windowed from "../Windowed";
import RecapDetails from "./RecapDetails";
import { seasonText } from "../../i18n";
import { Link } from "react-router-dom";
import { useState } from "react";
import { formatTime, recapCSV, localDay, periods, recapRange, recapGroups, type Period } from "../../services/recap";
import { usePageFilter, useMessages } from "../../services/preferences";
import { filters } from "../../services/settings";
import { useRecap } from "../../services/useRecap";
import PageHeader from "../PageHeader";
import RequestStatus from "../RequestStatus";
import SongCardList from "../card/SongCardList";
import CreatePlaylistButton from "../playlist/CreatePlaylistButton";

export default function RecapIndex() {
    const t = useMessages();
    const [today] = useState(() => new Date());
    const [period, setPeriod] = useState<Period>("Year");
    const [year, setYear] = useState(String(today.getFullYear()));
    const [from, setFrom] = useState(today.getFullYear() + "-01-01");
    const [to, setTo] = useState(localDay(today));
    const [anchor, setAnchor] = useState(localDay(today));
    const [month, setMonth] = useState(localDay(today).slice(0, 7));
    const [order, setOrder] = usePageFilter("recap");
    const [reverseOrder, setReverseOrder] = useState<typeof order>();
    const reversed = reverseOrder === order;
    const range = recapRange(period, Number(year), period === "Month" ? month : period === "Week" ? anchor : from, to, t.locale);
    const query = useRecap(range, true);
    const summary = query.data;
    const groups = recapGroups(summary?.rows ?? [], order, reversed, t.locale);
    const songs = groups.flatMap(group => group.rows.map(row => row.song));
    const ascending = ["Anime", "Artist", "Composer", "Song name"].includes(order) !== reversed;
    const unknown = order === "Artist" ? t.unknownArtist : order === "Composer" ? t.unknownComposer : t.unknownAnime;
    const title = period === "Lifetime" ? t.recap + " · " + t.Lifetime : range ? t.recap + " · " + seasonText(range.label, t) : t.recap;

    return <>
        <PageHeader title={title} subtitle={period === "Custom" || period === "Lifetime" ? undefined : range?.caption} songs={songs}>
            <CreatePlaylistButton source={{ title, ids: songs.map(song => song.annSongId) }} />
        </PageHeader>
        <div className="recap-period">
            <div className="section-tabs" role="group" aria-label={t.period}>
                {periods.map(value => <button key={value} aria-pressed={period === value}
                    onClick={() => setPeriod(value)}>{t[value]}</button>)}
            </div>
            {period === "Lifetime" ? null : period === "Month" ?
                <input type="month" aria-label={t.Month} className="form-control form-control-sm w-auto"
                    value={month} onChange={e => setMonth(e.target.value)} /> : period === "Week" ?
                <input type="date" aria-label={t.Week} className="form-control form-control-sm w-auto"
                    value={anchor} onChange={e => setAnchor(e.target.value)} /> : period === "Custom" ? <div className="d-flex flex-wrap gap-2">
                <label className="small">{t.from}<input type="date" className="form-control form-control-sm" value={from}
                    onChange={event => setFrom(event.target.value)} /></label>
                <label className="small">{t.through}<input type="date" className="form-control form-control-sm" value={to}
                    onChange={event => setTo(event.target.value)} /></label>
            </div> : <input type="number" className="form-control form-control-sm" aria-label={t.recapYear}
                min={1900} max={9998} value={year} onChange={event => setYear(event.target.value)} />}
        </div>
        {!range && <p role="alert" className="text-danger">{period === "Custom"
            ? t.invalidDates : t.invalidRecapYear}</p>}
        <RequestStatus query={query} />
        {summary && <>
            <dl className="recap-stats">
                <div><dt>{t.plays}</dt><dd>{summary.plays}</dd></div>
                <div><dt>{t.songs}</dt><dd>{summary.rows.length + summary.missing}</dd></div>
                <div><dt>{t["Listening time"]}</dt><dd>{formatTime(summary.seconds)}</dd></div>
            </dl>
            {summary.plays === 0 ? <p className="text-body-secondary">{t.noPlays}</p> :
                <p className="small text-body-secondary">{t.playRule} {t.measuredHint} {summary.estimated > 0 && t.estimatedPlays + " · " + summary.estimated}</p>}
            {summary.missing > 0 && <p className="alert alert-warning">{t.missingCount(summary.missing)} {t.excluded}</p>}
            <RecapDetails key={period + summary.start + summary.until} summary={summary} title={title} period={period}
                exportCSV={() => {
                    const csv = recapCSV(groups.flatMap(group => group.rows));
                    const link = document.createElement("a");
                    link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
                    link.download = "recap-" + localDay(new Date(summary.start)) + ".csv";
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                }} />
            {songs.length > 0 && <>
                <div className="filter-row mb-3" role="group" aria-label={t.sortBy}>
                    <span>{t.sortBy}</span>
                    {filters.recap.map(key => <button className="filter-chip" key={key} aria-pressed={order === key}
                        onClick={() => { setOrder(key); setReverseOrder(undefined); }}>{t[key]}</button>)}
                    <button className="btn btn-sm btn-outline-secondary" aria-label={t.reverse}
                        title={ascending ? t.ascending : t.descending} onClick={() => setReverseOrder(reversed ? undefined : order)}>
                        <i aria-hidden="true" className={ascending ? "bi bi-sort-up" : "bi bi-sort-down"} />
                    </button>
                </div>
                <Windowed count={groups.length} height={112}>{(start, end) => groups.slice(start, end).map(group => <div key={group.key} className="mb-3">
                    {group.label !== undefined && <h3 className="h6">{group.url
                        ? <Link to={group.url} className="link-body-emphasis">{group.label || unknown}</Link>
                        : group.label || unknown}</h3>}
                    <SongCardList songList={group.rows.map(row => row.song)} details={index => {
                        const row = group.rows[index];
                        const time = row.seconds ? formatTime(row.seconds) : "";
                        const last = order === "Last played" ? new Date(row.last).toLocaleString(t.locale) : "";
                        return ["#" + (group.offset + index + 1), t.playCount(row.count), time, last, row.anime].filter(Boolean).join(" · ");
                    }} />
                </div>)}</Windowed>
            </>}
        </>}
    </>;
}
