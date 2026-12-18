import { explain } from "../../services/database/storageErrors";
import { useMessages } from "../../services/preferences";
import { useState } from "react";
import { savePlaylist } from "../../services/database/playlists";
import type { PlaylistType } from "../../services/database/DexieDB";
import { notify } from "../../services/feedback";
import Dialog from "./Dialog";

type Props = {
    playlist?: PlaylistType;
    source?: { title: string; ids: number[] };
    close: () => void;
};

export default function PlaylistCreateModal({ playlist, source, close }: Props) {
    const t = useMessages();
    const [title, setTitle] = useState(playlist?.title ?? source?.title ?? "");
    const [cover, setCover] = useState(playlist?.thumbnail ?? "");
    const [description, setDescription] = useState(playlist?.description ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function save(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        setBusy(true);
        try {
            await savePlaylist(title, cover, playlist?.id, source, description.trim());
            notify((playlist ? t.saved : t.created) + " " + title.trim());
            close();
        } catch (err) {
            setError(explain(err, t.saveError));
            setBusy(false);
            form.querySelector("input")?.focus();
        }
    }

    return <Dialog title={playlist ? t.editPlaylist : t.createPlaylist} close={close}>
        <form onSubmit={save} id="playlist-create">
            {source && <p className="small text-body-secondary">{t.songCount(source.ids.length)} {t.currentOrder}</p>}
            <label className="w-100 mb-3">{t.name}
                <input className="form-control mt-1" required value={title} onChange={e => setTitle(e.target.value)} />
            </label>
            <label className="w-100 mb-3">{t.description}
                <textarea className="form-control" value={description} onChange={e => setDescription(e.target.value)} />
            </label>
            <label className="w-100 mb-3">{t.coverURL}
                <input className="form-control mt-1" type="url" placeholder="https://" value={cover.startsWith("data:") ? "" : cover} onChange={e => setCover(e.target.value)} />
            </label>
            <label className="w-100 mb-3">{t.fileCover}
                <input type="file" className="form-control" accept="image/jpeg,image/png,image/webp" onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 1_048_576 || !/^image\/(png|jpeg|webp)$/.test(file.type)) return setError(t.fileCover);
                    const reader = new FileReader();
                    reader.onload = () => { setCover(String(reader.result)); setError(""); };
                    reader.onerror = () => setError(t.invalidCover);
                    reader.onloadend = () => setBusy(false);
                    setBusy(true);
                    reader.readAsDataURL(file);
                }} />
            </label>
            {cover.startsWith("data:") && <div className="mb-3">
                <img src={cover} alt={t.cover} width="80" />
                <button type="button" className="btn btn-sm" onClick={() => setCover("")}>{t.delete}</button>
            </div>}
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button type="submit" className="btn btn-accent" disabled={busy || !title.trim()}>{playlist ? t.save : t.create}</button>
        </form>
    </Dialog>;
}
