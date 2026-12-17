import { useState } from "react";
import PlaylistCreateModal from "./PlaylistCreateModal";
import { library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import { notify } from "../../services/feedback";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import RequestStatus from "../RequestStatus";
import Dialog from "./Dialog";

export default function PlaylistAddModal({ song, close }: { song: JsonSong; close: () => void }) {
    const query = useResource("playlists", library.getAllPlaylists, true);
    const [id, setId] = useState(0);
    const [creating, setCreating] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function add() {
        setBusy(true);
        try {
            await library.addSongToPlaylist(id, song.annSongId);
            notify("Song added to playlist.");
            close();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add song.");
            setBusy(false);
        }
    }

    if (creating) return <PlaylistCreateModal source={{ title: "", ids: [song.annSongId] }} close={close} />;

    return <Dialog title="Add to Playlist" close={close}>
        <p>{song.songName} · {song.songArtist}</p>
        <RequestStatus query={query} />
        {!!query.data?.length && <div id="playlist-add">
            <select className="form-select mb-3" aria-label="Playlist" value={id} onChange={e => setId(Number(e.target.value))}>
                <option value={0}>Select a playlist</option>
                {query.data.map(p => {
                    const included = p.songsCollections.includes(song.annSongId);
                    return <option key={p.id} disabled={included} value={p.id}>{p.title}{included && " (already added)"}</option>;
                })}
            </select>
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button className="btn btn-accent" disabled={!id || busy} onClick={add}>Add</button>
        </div>}
        <button type="button" className="btn btn-outline-secondary mt-2" disabled={busy} onClick={() => setCreating(true)}>
            Create Playlist
        </button>
    </Dialog>;
}
