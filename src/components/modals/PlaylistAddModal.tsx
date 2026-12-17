import { useState } from "react";
import { Link } from "react-router-dom";
import { library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import { notify } from "../../services/feedback";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import RequestStatus from "../RequestStatus";
import Dialog from "./Dialog";

export default function PlaylistAddModal({ song, close }: { song: JsonSong; close: () => void }) {
    const query = useResource("playlists", library.getAllPlaylists, true);
    const [id, setId] = useState(0);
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

    return <Dialog title="Add to Playlist" close={close}>
        <p>{song.songName} · {song.songArtist}</p>
        <RequestStatus query={query} />
        {query.data && (query.data.length ? <div id="playlist-add">
            <select className="form-select mb-3" aria-label="Playlist" value={id} onChange={e => setId(Number(e.target.value))}>
                <option value={0}>Select a playlist</option>
                {query.data.map(p => {
                    const included = p.songsCollections.includes(song.annSongId);
                    return <option key={p.id} disabled={included} value={p.id}>{p.title}{included && " (already added)"}</option>;
                })}
            </select>
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button className="btn btn-success" disabled={!id || busy} onClick={add}>Add</button>
        </div> : <Link to="/playlist" onClick={close}>Create a playlist first</Link>)}
    </Dialog>;
}
