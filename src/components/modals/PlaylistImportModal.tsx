import { explain } from "../../services/database/storageErrors";
import { useMessages } from "../../services/preferences";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { parseBackup, titleKey, type Backup, type ImportMode } from "../../services/database/backup";
import { importPlaylist } from "../../services/database/playlists";
import type { PlaylistType } from "../../services/database/DexieDB";
import Dialog from "./Dialog";

export default function PlaylistImportModal({ playlists, close }: { playlists: PlaylistType[]; close: () => void }) {
    const t = useMessages();
    const [backup, setBackup] = useState<Backup>();
    const [mode, setMode] = useState<ImportMode>("create");
    const [target, setTarget] = useState<number>();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const conflicts = backup ? playlists.filter(p => titleKey(p.title) === titleKey(backup.playlist.title)) : [];

    async function load(file?: File) {
        setError("");
        setBackup(undefined);
        setMode("create");
        setTarget(undefined);
        if (!file) return;
        setBusy(true);
        try {
            setBackup(parseBackup(await file.text()));
        } catch (err) {
            setError(err instanceof Error && !(err instanceof SyntaxError) ? err.message : t.invalidJson);
        } finally {
            setBusy(false);
        }
    }

    async function restore() {
        if (!backup) return;
        if (mode === "replace" && !window.confirm(t.confirmReplace)) return;
        setBusy(true);
        try {
            const id = await importPlaylist(backup, mode, target ?? conflicts[0]?.id);
            close();
            navigate("/playlist/" + id);
        } catch (err) {
            setError(explain(err, t.importError));
            setBusy(false);
        }
    }

    return <Dialog title={t.importPlaylist} close={close}>
        <input type="file" accept=".json,application/json" aria-label={t.playlistJson} className="form-control mb-3"
            onChange={e => load(e.target.files?.[0])} disabled={busy} />
        {backup && <>
            <p><strong>{backup.playlist.title}</strong> · {t.songCount(backup.songs.length)}</p>
            {conflicts.length > 0 && <fieldset className="mb-3">
                <legend className="fs-6">{t.duplicate}</legend>
                {conflicts.length > 1 && <select aria-label={t.target} className="form-select"
                    value={target ?? conflicts[0].id} onChange={e => setTarget(Number(e.target.value))}>
                    {conflicts.map(p => <option key={p.id} value={p.id}>#{p.id} · {t.songCount(p.songsCollections.length)}</option>)}
                </select>}
                {(["create", "merge", "replace"] as const).map(action =>
                    <label key={action} className="d-block">
                        <input type="radio" name="conflict" value={action} checked={mode === action} onChange={() => setMode(action)} />
                        {" "}{ { create: t.rename, merge: t.merge, replace: t.replace }[action] }
                    </label>)}
            </fieldset>}
        </>}
        {error && <p className="text-danger" role="alert">{error}</p>}
        <button className="btn btn-accent" onClick={restore} disabled={busy || !backup}>{busy ? t.wait : t.importFile}</button>
    </Dialog>;
}
