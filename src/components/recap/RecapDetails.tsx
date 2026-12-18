import { songTypeText } from "../../i18n";
import { db } from "../../services/database/useDexieDB";
import { deleteListen } from "../../services/database/history";
import { useResource } from "../../services/resources";
import { notify } from "../../services/feedback";
import { useContext, useState } from "react";
import { Membership } from "../card/membership";
import { entityRanking, formatTime, previousDates, recapRange, sortRecap, topTen, type Period } from "../../services/recap";
import { useRecap } from "../../services/useRecap";
import { useMessages } from "../../services/preferences";
import RequestStatus from "../RequestStatus";

type Summary = NonNullable<ReturnType<typeof useRecap>["data"]>;
const modes = ["rankings", "charts", "recent", "compare"] as const;
const kinds = ["Artist", "Composer", "Anime", "playlists", "genres", "songKind"] as const;
const units = ["daily", "monthly", "hourly"] as const;

function Comparison({ summary, period }: { summary: Summary; period: Period }) {
    const t = useMessages();
    const dates = previousDates(summary.start, summary.until, period);
    const [start, setStart] = useState(dates?.from ?? "");
    const [end, setEnd] = useState(dates?.to ?? "");
    const range = recapRange("Custom", 0, start, end, t.locale);
    const query = useRecap(range);
    const ranking = sortRecap(summary.rows, "Most played", false, t.locale);
    const prior = new Map(sortRecap(query.data?.rows ?? [], "Most played", false, t.locale)
        .map((row, i) => [row.song.annSongId, i + 1]));
    return <>
        <div className="d-flex gap-2 flex-wrap">
            <label>{t.from}<input type="date" className="form-control" value={start} onChange={e => setStart(e.target.value)} /></label>
            <label>{t.through}<input type="date" className="form-control" value={end} onChange={e => setEnd(e.target.value)} /></label>
        </div>
        {start && end && !range && <p role="alert">{t.invalidDates}</p>}
        <RequestStatus query={query} />
        {query.data && <table className="table">
            <thead><tr><th>{t.compare}</th><th>{t.period}</th><th>{range?.caption}</th></tr></thead>
            <tbody>
                <tr><th>{t.plays}</th><td>{summary.plays}</td><td>{query.data.plays}</td></tr>
                <tr><th>{t.songs}</th><td>{summary.rows.length + summary.missing}</td><td>{query.data.rows.length + query.data.missing}</td></tr>
                <tr><th>{t["Listening time"]}</th><td>{formatTime(summary.seconds)}</td><td>{formatTime(query.data.seconds)}</td></tr>
            </tbody>
        </table>}
        {query.data && <>
            <h3 className="h6">{t.rankChanges}</h3>
            <ol className="overflow-auto" style={{ maxHeight: 260 }}>
                {ranking.map((row, i) => {
                    const was = prior.get(row.song.annSongId);
                    const diff = was ? was - i - 1 : 0;
                    return <li key={row.song.annSongId}>{row.song.songName} · {row.song.songArtist}
                        <strong className="ms-2">{!was ? t.newEntry : diff > 0 ? "↑ " + diff : diff < 0 ? "↓ " + -diff : "—"}</strong>
                    </li>;
                })}
            </ol>
        </>}
    </>;
}

function saveImage(title: string, caption: string, labels: string[]) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#162530";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = "#8ae4c9";
    ctx.font = "bold 30px system-ui";
    ctx.fillText("Anime Song Player", 64, 85);
    ctx.font = "bold 62px system-ui";
    ctx.fillText(title, 64, 174, 948);
    ctx.fillStyle = "#ffffff";
    ctx.font = "32px system-ui";
    ctx.fillText(caption, 64, 238, 948);
    labels.forEach((line, index) => ctx.fillText(line, 64, 350 + index * 73, 948));
    const link = document.createElement("a");
    link.download = "recap.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
}

function Highlights({ summary }: { summary: Summary }) {
    const t = useMessages();
    const song = topTen(summary.rows, t.locale)[0];
    const artist = entityRanking(summary.rows, "Artist")[0];
    const anime = entityRanking(summary.rows, "Anime")[0];
    const day = summary.days.reduce((best, next) => best.count < next.count ? next : best);
    const cards = [
        [t["Most played"], song?.song.songName, song?.count],
        [t.Artist, artist?.name, artist?.count],
        [t.Anime, anime?.name, anime?.count],
        [t.busiest, new Date(day.day + "T12:00").toLocaleDateString(t.locale), day.count],
    ] as const;
    return <details className="mb-3">
        <summary className="fw-semibold">{t.highlights} · {new Date(summary.start).getFullYear()}</summary>
        <div className="row g-2 mt-1">
            {cards.map(([title, name, count], i) => !!count && <div key={title} className="col-6 col-lg-3">
                <div className="rounded-3 p-3 h-100 text-white text-break"
                    style={{ background: `linear-gradient(135deg, hsl(${218 + i * 26} 54% 32%), #1d2334)` }}>
                    <small>{title}</small><h3 className="h5 mt-3">{name}</h3>{t.playCount(count)}
                </div>
            </div>)}
        </div>
    </details>;
}

export default function RecapDetails({ summary, title, period, exportCSV }: {
    summary: Summary; title: string; period: Period; exportCSV: () => void;
}) {
    const t = useMessages();
    const { lists } = useContext(Membership);
    const [mode, setMode] = useState<typeof modes[number]>();
    const [kind, setKind] = useState<typeof kinds[number]>("Artist");
    const [unit, setUnit] = useState<typeof units[number]>("monthly");
    const [limit, setLimit] = useState(30);
    const genres = useResource(mode === "rankings" && kind === "genres" ? "genres" : null,
        async () => new Map((await db.thumbnails.toArray()).map(row => [row.annId, row.genres])), true);
    function ranks() {
        if (mode !== "rankings") return [];
        if (kind === "playlists") return lists.map(list => ({
            name: list.title, count: summary.playlistCounts[list.id!] ?? 0,
        })).filter(item => item.count).sort((a, b) => b.count - a.count);
        if (kind === "genres" || kind === "songKind") {
            const totals = new Map<string, number>();
            for (const { song, count } of summary.rows) {
                const labels = kind === "genres" ? genres.data?.get(song.annId) ?? []
                    : [songTypeText(song.songType?.split(" ")[0], t)];
                for (const label of new Set(labels)) if (label) totals.set(label, (totals.get(label) ?? 0) + count);
            }
            return [...totals].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
        }
        return entityRanking(summary.rows, kind);
    }
    const ranking = ranks();
    const counts = new Map<string, number>();
    const recent = useResource(mode === "recent" ? summary.start + "/" + summary.until + "/" + limit : null,
        () => db.listened.where("date").between(summary.start, summary.until).reverse().limit(limit).toArray(), true);
    if (mode === "charts") for (const day of summary.days) {
        if (unit === "hourly") day.hours.forEach((n, i) => {
            const key = String(i).padStart(2, "0") + "h";
            if (n) counts.set(key, (counts.get(key) ?? 0) + n);
        });
        else {
            const key = day.day.slice(0, unit === "monthly" ? 7 : 10);
            counts.set(key, (counts.get(key) ?? 0) + day.count);
        }
    }
    const max = Math.max(1, ...counts.values());
    const names = new Map(summary.rows.map(r => [r.song.annSongId, r.song.songName]));
    return <section className="mb-3">
        {period === "Year" && !!summary.days.length && <Highlights summary={summary} />}
        <div className="d-flex flex-wrap gap-2 mb-2">
            {modes.map(option => <button key={option} className="btn btn-sm btn-outline-secondary"
                aria-pressed={option === mode} onClick={() => setMode(mode === option ? undefined : option)}>{t[option]}</button>)}
            <button className="btn btn-sm btn-outline-secondary" disabled={!summary.rows.length} onClick={exportCSV}>{t.csvExport}</button>
            <button disabled={!summary.plays} className="btn btn-sm btn-outline-secondary" onClick={() =>
                saveImage(title, t.playCount(summary.plays) + " · " + formatTime(summary.seconds),
                    topTen(summary.rows, t.locale).map((r, i) => (i + 1) + ". " + r.song.songName + " · " + r.song.songArtist + " · " + t.playCount(r.count)))}>
                {t.imageExport}
            </button>
        </div>
        {mode === "compare" && <Comparison summary={summary} period={period} />}
        {mode === "rankings" && <>
            <div className="filter-row">{kinds.map(key => <button key={key} className="filter-chip"
                aria-pressed={kind === key} onClick={() => setKind(key)}>{t[key]}</button>)}</div>
            {kind === "genres" && <p className="small text-body-secondary">{t.genreHint}</p>}
            {!ranking.length && <p>{t.noInfo}</p>}
            <ol className="overflow-auto mt-2" style={{ maxHeight: 300 }}>{ranking.map(({ name, count }, i) =>
                <li key={i}>{name} · {t.playCount(count)}</li>)}</ol>
        </>}
        {mode === "charts" && <>
            <div className="filter-row mb-2">{units.map(key => <button key={key} className="filter-chip"
                aria-pressed={unit === key} onClick={() => setUnit(key)}>{t[key]}</button>)}</div>
            <div style={{ maxHeight: 300 }} className="overflow-auto">
                {[...counts].sort(([a], [b]) => a.localeCompare(b)).map(([key, count]) =>
                    <div key={key} className="d-flex align-items-center gap-2">
                        <span>{key}</span><meter className="flex-grow-1" aria-label={key} value={count} max={max} />{count}
                    </div>)}
            </div>
        </>}
        {mode === "recent" && <>
            <RequestStatus query={recent} />
            <ol className="overflow-auto" style={{ maxHeight: 320 }}>
                {recent.data?.map(row => <li key={row.id}>
                    {new Date(row.date).toLocaleString(t.locale)} · {names.get(row.id_rel) || t.unavailable}
                    <button className="btn btn-sm btn-outline-danger ms-2" onClick={() => {
                        if (confirm(t.clearPrompt + " " + new Date(row.date).toLocaleString(t.locale))) {
                            void deleteListen(row.id!).catch(() => notify(t.removeError));
                        }
                    }}>{t.delete}</button>
                </li>)}
            </ol>
            {summary.plays > limit && <button className="btn btn-sm btn-outline-secondary"
                onClick={() => setLimit(limit + 30)}>{t.more}</button>}
        </>}
    </section>;
}
