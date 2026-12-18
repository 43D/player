import { library } from "../../services/database/useDexieDB";
import AnnApi from "../../services/infra/Ann/AnnApi";
import { coverUrl } from "../../services/database/backup";
import { Cover } from "../playlist/PlaylistCards";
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
    const [category, setCategory] = useState(playlist?.category ?? "");
    const [pinned, setPinned] = useState(!!playlist?.pinned);
    const [artwork, setArtwork] = useState(playlist?.artwork);
    const ids = playlist?.songsCollections ?? source?.ids;
    const [description, setDescription] = useState(playlist?.description ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function generate() {
        if (!ids || !confirm(t.artConsent)) return;
        setBusy(true);
        setError("");
        try {
            const songs = await library.getSongsByIds(ids);
            const keys = [...new Set(songs.map(song => song.annId))].slice(0, 4);
            const urls = await Promise.all(keys.map(async id => {
                try {
                    return coverUrl((await library.getThumbnail(id))?.url || (await AnnApi().getAnimeData(id)).image_cover || "");
                } catch { return ""; }
            }));
            const images = [...new Set(urls.filter(url => url.startsWith("https://")))];
            if (!images.length) return setError(t.noArt);
            setArtwork(images);
            setCover("");
        } finally { setBusy(false); }
    }

    async function save(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        setBusy(true);
        try {
            await savePlaylist(title, cover, playlist?.id, source, description.trim(), { category: category.trim(), pinned, artwork: cover ? undefined : artwork });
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
            <label className="w-100 mb-3">{t.category}
                <input className="form-control" value={category} onChange={event => setCategory(event.target.value)} />
            </label>
            <label className="form-check mb-3"><input className="form-check-input" type="checkbox" checked={pinned}
                onChange={event => setPinned(event.target.checked)} />{t.pinList}</label>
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
            {!!ids?.length && <button type="button" className="btn btn-sm btn-outline-secondary d-block mb-3" disabled={busy}
                onClick={generate}>{t.createArt}</button>}
            {!cover && !!artwork?.length && <div style={{ width: 100 }} className="mb-2"><Cover url="" artwork={artwork} />
                <button type="button" className="btn btn-sm" onClick={() => setArtwork(undefined)}>{t.delete}</button>
            </div>}
            {cover.startsWith("data:") && <div className="mb-3">
                <img src={cover} alt={t.cover} width="80" />
                <button type="button" className="btn btn-sm" onClick={() => setCover("")}>{t.delete}</button>
            </div>}
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button type="submit" className="btn btn-accent" disabled={busy || !title.trim()}>{playlist ? t.save : t.create}</button>
        </form>
    </Dialog>;
}
