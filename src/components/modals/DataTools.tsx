import { db } from "../../services/database/useDexieDB";
import { player } from "../../services/player";
import { readConfig } from "../../services/settings";
import { explain } from "../../services/database/storageErrors";
import { exportArchive, restoreArchive } from "../../services/database/archive";
import { useState, useEffect } from "react";
import { configure, getConfig, useMessages } from "../../services/preferences";
import { migrateLegacy } from "../../services/database/transfer";

export default function DataTools() {
    const t = useMessages();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");

    const [size, setSize] = useState<number>();
    const categories = ["history", "playlists", "queue", "covers", "searchHistory"] as const;
    const [category, setCategory] = useState<typeof categories[number]>("covers");

    useEffect(() => {
        const modal = document.getElementById("configsModal");
        const estimate = () => navigator.storage?.estimate?.().then(data => setSize(data.usage)).catch(() => setSize(undefined));
        modal?.addEventListener("shown.bs.modal", estimate);
        return () => modal?.removeEventListener("shown.bs.modal", estimate);
    }, []);

    function reset() {
        if (!confirm(t.resetPrompt)) return;
        const { lastPlayedSongId, position, searches } = getConfig();
        configure({ ...readConfig(null, null, navigator.languages), lastPlayedSongId, position, searches });
        player.volume();
    }

    async function clearCategory() {
        if (!confirm(t.clearPrompt + " " + (category === "playlists" ? t.listClearHint : t[category]))) return;
        switch (category) {
            case "covers": await db.thumbnails.clear(); break;
            case "searchHistory": configure({ searches: [] }); break;
            case "history": await db.transaction("rw", db.listened, db.listenedPlaylist, async () => {
                await db.listened.clear();
                await db.listenedPlaylist.clear();
            }); break;
            case "playlists": await db.transaction("rw", db.playlists, db.listenedPlaylist, async () => {
                await db.playlists.clear();
                await db.listenedPlaylist.clear();
            }); break;
            case "queue": player.clear(); break;
        }
        setMessage(t.saved);
        setSize((await navigator.storage?.estimate?.())?.usage);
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

    return <fieldset disabled={busy} className="my-3">
        <legend className="h6">{t.dataTools}</legend>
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
        {size !== undefined && <p className="small mt-2">{t.used} · {(size / 1048576).toLocaleString(t.locale, { maximumFractionDigits: 2 })} MB</p>}
        <button className="btn btn-sm btn-outline-secondary d-block my-2" onClick={reset}>{t.resetSettings}</button>
        <div className="d-flex gap-2">
            <select aria-label={t.clearData} className="form-select form-select-sm" value={category}
                onChange={e => setCategory(e.target.value as typeof category)}>
                {categories.map(name => <option key={name} value={name}>{t[name]}</option>)}
            </select>
            <button className="btn btn-sm btn-outline-danger" onClick={() => run(clearCategory)}>{t.delete}</button>
        </div>
        <div className="small mt-2" role="status">{busy ? t.wait : message}</div>
    </fieldset>;
}
