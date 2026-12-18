import { explain } from "../../services/database/storageErrors";
import { useMessages } from "../../services/preferences";
import { useState } from "react";
import PlaylistCreateModal from "./PlaylistCreateModal";
import { library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import { notify } from "../../services/feedback";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import RequestStatus from "../RequestStatus";
import Dialog from "./Dialog";

export default function PlaylistAddModal({ song, close }: { song: JsonSong; close: () => void }) {
    const t = useMessages();
    const query = useResource("playlists", library.getAllPlaylists, true);
    const [id, setId] = useState(0);
    const [creating, setCreating] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function add() {
        setBusy(true);
        try {
            await library.addSongToPlaylist(id, song.annSongId);
            notify(t.added + " " + song.songName);
            close();
        } catch (err) {
            setError(explain(err, t.addError));
            setBusy(false);
        }
    }

    if (creating) return <PlaylistCreateModal source={{ title: "", ids: [song.annSongId] }} close={close} />;

    return <Dialog title={t.addPlaylist} close={close}>
        <p>{song.songName} · {song.songArtist}</p>
        <RequestStatus query={query} />
        {!!query.data?.length && <div id="playlist-add">
            <select className="form-select mb-3" aria-label={t.playlist} value={id} onChange={e => setId(Number(e.target.value))}>
                <option value={0}>{t.selectPlaylist}</option>
                {query.data.map(p => {
                    const included = p.songsCollections.includes(song.annSongId);
                    return <option key={p.id} disabled={included} value={p.id}>{p.title}{included && " " + t.alreadyAdded}</option>;
                })}
            </select>
            {error && <p role="alert" className="text-danger">{error}</p>}
            <button className="btn btn-accent" disabled={!id || busy} onClick={add}>{t.add}</button>
        </div>}
        <button type="button" className="btn btn-outline-secondary mt-2" disabled={busy} onClick={() => setCreating(true)}>
            {t.createPlaylist}
        </button>
    </Dialog>;
}
