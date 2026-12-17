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
    const [title, setTitle] = useState(playlist?.title ?? source?.title ?? "");
    const [cover, setCover] = useState(playlist?.thumbnail ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function save(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        setBusy(true);
        try {
            await savePlaylist(title, cover, playlist?.id, source);
            notify(playlist ? "Playlist saved." : "Playlist created.");
            close();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save playlist.");
            setBusy(false);
            form.querySelector("input")?.focus();
        }
    }

    return <Dialog title={playlist ? "Edit playlist" : "Create Playlist"} close={close}>
        <form onSubmit={save} id="playlist-create">
            {source && <p className="small text-body-secondary">{source.ids.length} {source.ids.length === 1 ? "song" : "songs"} in the current order</p>}
            <label className="w-100 mb-3">Name
                <input className="form-control mt-1" required value={title} onChange={e => setTitle(e.target.value)} />
            </label>
            <label className="w-100 mb-3">Cover image URL (optional)
                <input className="form-control mt-1" type="url" placeholder="https://" value={cover} onChange={e => setCover(e.target.value)} />
            </label>
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button type="submit" className="btn btn-accent" disabled={busy || !title.trim()}>{playlist ? "Save" : "Create"}</button>
        </form>
    </Dialog>;
}
