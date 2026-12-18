import { useContext, useState } from "react";
import { Membership } from "../card/membership";
import { entityRanking, formatTime, localDay, recapRange, topTen } from "../../services/recap";
import { useRecap } from "../../services/useRecap";
import { useMessages } from "../../services/preferences";
import RequestStatus from "../RequestStatus";

type Summary = NonNullable<ReturnType<typeof useRecap>["data"]>;
const modes = ["rankings", "charts", "recent", "compare"] as const;
const kinds = ["Artist", "Composer", "Anime", "playlists"] as const;
const units = ["daily", "monthly", "hourly"] as const;

function Comparison({ summary }: { summary: Summary }) {
    const t = useMessages();
    const [start, setStart] = useState("");
    const [end, setEnd] = useState("");
    const range = recapRange("Custom", 0, start, end, t.locale);
    const query = useRecap(range);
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

export default function RecapDetails({ summary, title }: { summary: Summary; title: string }) {
    const t = useMessages();
    const { lists } = useContext(Membership);
    const [mode, setMode] = useState<typeof modes[number]>();
    const [kind, setKind] = useState<typeof kinds[number]>("Artist");
    const [unit, setUnit] = useState<typeof units[number]>("monthly");
    const [limit, setLimit] = useState(30);
    const ranking = mode !== "rankings" ? [] : kind === "playlists" ? lists.map(list => ({
        name: list.title, count: summary.playlistCounts[list.id!] ?? 0,
    })).filter(item => item.count).sort((a, b) => b.count - a.count) : entityRanking(summary.rows, kind);
    const counts = new Map<string, number>();
    if (mode === "charts") for (const event of summary.events) {
        const date = new Date(event.date);
        const key = unit === "hourly" ? String(date.getHours()).padStart(2, "0") + "h"
            : localDay(date).slice(0, unit === "monthly" ? 7 : 10);
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const max = Math.max(1, ...counts.values());
    const names = new Map(summary.rows.map(r => [r.song.annSongId, r.song.songName]));
    return <section className="mb-3">
        <div className="d-flex flex-wrap gap-2 mb-2">
            {modes.map(option => <button key={option} className="btn btn-sm btn-outline-secondary"
                aria-pressed={option === mode} onClick={() => setMode(mode === option ? undefined : option)}>{t[option]}</button>)}
            <button disabled={!summary.plays} className="btn btn-sm btn-outline-secondary" onClick={() =>
                saveImage(title, t.playCount(summary.plays) + " · " + formatTime(summary.seconds),
                    topTen(summary.rows, t.locale).map((r, i) => (i + 1) + ". " + r.song.songName + " · " + r.song.songArtist + " · " + t.playCount(r.count)))}>
                {t.imageExport}
            </button>
        </div>
        {mode === "compare" && <Comparison summary={summary} />}
        {mode === "rankings" && <>
            <div className="filter-row">{kinds.map(key => <button key={key} className="filter-chip"
                aria-pressed={kind === key} onClick={() => setKind(key)}>{t[key]}</button>)}</div>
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
            <ol className="overflow-auto" style={{ maxHeight: 320 }}>
                {summary.events.slice(-limit).reverse().map((row, i) => <li key={i}>
                    {new Date(row.date).toLocaleString(t.locale)} · {names.get(row.id_rel) || t.unavailable}
                </li>)}
            </ol>
            {summary.plays > limit && <button className="btn btn-sm btn-outline-secondary"
                onClick={() => setLimit(limit + 30)}>{t.more}</button>}
        </>}
    </section>;
}
