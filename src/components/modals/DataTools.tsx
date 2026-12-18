import { inspectStorage, removeOrphans } from "../../services/database/storage";
import { clearDownloads } from "../../services/database/offline";
import { db } from "../../services/database/useDexieDB";
import { player } from "../../services/player";
import { readConfig } from "../../services/settings";
import { explain } from "../../services/database/storageErrors";
import { exportArchive, restoreArchive } from "../../services/database/archive";
import { useState } from "react";
import { configure, getConfig, useMessages } from "../../services/preferences";
import { migrateLegacy } from "../../services/database/transfer";

export default function DataTools() {
    const t = useMessages();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");

    const [report, setReport] = useState<Awaited<ReturnType<typeof inspectStorage>>>();
    const categories = ["automaticDownloads", "downloads", "history", "playlists", "queue", "covers", "searchHistory"] as const;
    const [category, setCategory] = useState<typeof categories[number]>("covers");

    async function clearAll() {
        if (!confirm(t.confirmClear)) return;
        player.pause();
        try {
            await db.delete();
            for (const key of ["config", "configs", "bottomMenuHeight"]) localStorage.removeItem(key);
            location.reload();
        } catch {
            alert(t.clearError);
        }
    }

    function reset() {
        if (!confirm(t.resetPrompt)) return;
        const { lastPlayedSongId, position, searches, savedQueries } = getConfig();
        configure({ ...readConfig(null, null, navigator.languages), lastPlayedSongId, position, searches, savedQueries });
        player.volume();
    }

    async function clearCategory() {
        const label = category === "playlists" ? t.listClearHint : category === "downloads" ? t.allDownloads : t[category];
        if (!confirm(t.clearPrompt + " " + label)) return;
        switch (category) {
            case "automaticDownloads": await clearDownloads(true); break;
            case "downloads": await clearDownloads(); break;
            case "covers": await db.thumbnails.clear(); break;
            case "searchHistory": configure({ searches: [] }); break;
            case "history": await db.transaction("rw", db.daily, db.listened, db.listenedPlaylist, async () => {
                await db.listened.clear();
                await db.daily.clear();
                await db.listenedPlaylist.clear();
            }); break;
            case "playlists": await db.transaction("rw", db.playlists, db.listenedPlaylist, async () => {
                await db.playlists.clear();
                await db.listenedPlaylist.clear();
            }); break;
            case "queue": player.clear(); break;
        }
        setReport(undefined);
        setMessage(t.dataCleared);
    }

    async function run(action: () => Promise<void>) {
        setBusy(true);
        setMessage("");
        try { await action(); }
        catch (error) { setMessage(explain(error, t.importError)); }
        finally { setBusy(false); }
    }

    async function migrate() {
        if (!confirm(t.migrationHint)) return;
        const result = await migrateLegacy();
        setMessage([t.songCount(result.songs), t.imported + " " + result.added, t.skipped + " " + result.skipped].join(" · "));
        if (result.current && confirm(t.reloadQueue)) location.reload();
    }

    return <fieldset disabled={busy}>
        <div className="d-flex flex-wrap gap-2">
            <button className="btn btn-sm btn-outline-secondary" onClick={() => run(() => exportArchive(false))}>{t.allLists}</button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => run(() => exportArchive(true))}>{t.fullBackup}</button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => run(migrate)}>{t.migrate}</button>
        </div>
        <label className="small w-100 mt-2">{t.restoreData}
            <input type="file" className="form-control form-control-sm" accept=".json" onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void run(async () => {
                    const result = await restoreArchive(await file.text());
                    if (result) setMessage(t.imported + " " + result.added);
                });
            }} />
        </label>
        <small className="text-body-secondary">{t.backupHint}</small>
        <button className="btn btn-sm btn-outline-secondary d-block my-2" onClick={() => run(async () => setReport(await inspectStorage()))}>{t.inspectStorage}</button>
        {report && <div className="small mb-3">
            <p>{t.estimates}</p>
            <dl className="row row-cols-2">{(Object.keys(report.sizes) as (keyof typeof report.sizes)[]).map(key =>
                <div key={key}><dt>{t[key]}</dt><dd>{(report.sizes[key] / 1024).toLocaleString(t.locale, { maximumFractionDigits: 1 })} KiB</dd></div>)}</dl>
            <details><summary>{t.failedTracks} · {report.failed.length}</summary>
                <ul className="overflow-auto" style={{ maxHeight: 180 }}>{report.failed.map(item => <li key={item}>{item}</li>)}</ul>
            </details>
            <details><summary>{t.orphans} · {report.orphans.length}</summary>
                <ol className="overflow-auto" style={{ maxHeight: 180 }}>{report.orphans.map(song =>
                    <li key={song.annSongId}>{song.songName} · {song.songArtist} (#{song.annSongId})</li>)}</ol>
                {!!report.orphans.length && <button className="btn btn-sm btn-outline-danger" onClick={() => run(async () => {
                    if (!confirm(t.removeOrphans + " (" + report.orphans.length + ")?")) return;
                    await removeOrphans(report.orphans.map(song => song.annSongId));
                    setReport(await inspectStorage());
                })}>{t.removeOrphans}</button>}
            </details>
        </div>}
        <div className="border-top mt-3 pt-3">
            <label className="small mb-1" htmlFor="clear-category">{t.clearData}</label>
            <div className="d-flex flex-wrap gap-2">
                <select id="clear-category" className="form-select form-select-sm" value={category}
                    onChange={e => setCategory(e.target.value as typeof category)}>
                    {categories.map(name => <option key={name} value={name}>{name === "downloads" ? t.allDownloadsShort : t[name]}</option>)}
                </select>
                <button className="btn btn-sm btn-outline-danger" onClick={() => run(clearCategory)}>{t.delete}</button>
            </div>
            {category === "downloads" && <small className="text-danger">{t.allDownloads}</small>}
            <div className="d-flex flex-wrap gap-2 mt-3">
                <button className="btn btn-sm btn-outline-secondary" onClick={reset}>{t.resetSettings}</button>
                <button className="btn btn-sm btn-outline-danger" onClick={clearAll}>{t.clearAll}</button>
            </div>
        </div>
        <div className="small mt-2" role="status">{busy ? t.wait : message}</div>
    </fieldset>;
}
