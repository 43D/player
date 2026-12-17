import { useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { library } from "../../../services/database/useDexieDB";
import { deletePlaylist, exportPlaylist } from "../../../services/database/playlists";
import { player } from "../../../services/player";
import { notify } from "../../../services/feedback";
import { useResource } from "../../../services/resources";
import RequestStatus from "../../RequestStatus";
import PlaylistCreateModal from "../../modals/PlaylistCreateModal";
import GroupedSongs from "../../card/GroupedSongs";
import PageHeader from "../../PageHeader";
import { Cover } from "../PlaylistCards";

export default function PlaylistEditIndex() {
    const navigate = useNavigate();
    const id = Number(useParams().idPlaylist);
    const [editing, setEditing] = useState(false);
    const query = useResource(id, async () => {
        if (!Number.isSafeInteger(id) || id <= 0) return null;
        const playlist = await library.getPlaylist(id);
        if (!playlist) return null;
        const songs = await library.getSongsByIds(playlist.songsCollections);
        return { playlist, songs };
    }, true);
    if (query.data === null) return <p className="p-3">Playlist not found. <Link to="/playlist">Open playlists</Link></p>;
    if (!query.data) return <RequestStatus query={query} />;
    const { playlist, songs } = query.data;
    const missing = playlist.songsCollections.length - songs.length;

    function remove(songId: number) {
        library.removeSongFromPlaylist(id, songId).catch(() => notify("Could not remove song."));
    }
    return <>
        <PageHeader title={playlist.title}>
            <button className="btn btn-sm btn-accent" disabled={!songs.length} onClick={() => player.playCollection(playlist.songsCollections, id)}>Play</button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(true)}><i aria-hidden="true" className="bi bi-pencil me-1" />Edit</button>
            <button className="btn btn-sm btn-outline-secondary" disabled={!!missing} onClick={() => exportPlaylist(id).catch(error => notify(error.message))}>Backup</button>
            <button className="btn btn-sm btn-outline-danger" onClick={() => deletePlaylist(playlist).then(deleted => {
                if (deleted) navigate("/playlist", { replace: true });
            }).catch(() => notify("Could not delete playlist."))}>Delete</button>
        </PageHeader>
        <div className="row g-3">
            <aside className="col-md-3 text-center">
                <Cover url={playlist.thumbnail} />
                <p className="text-body-secondary mt-2">{songs.length} {songs.length === 1 ? "song" : "songs"} · {playlist.listenedCount} {playlist.listenedCount === 1 ? "play" : "plays"}</p>
            </aside>
            <div className="col-md-9">
                {missing > 0 && <p className="alert alert-warning">{missing} unavailable tracks. Backup disabled until these tracks are restored or removed.
                    {playlist.songsCollections.filter(songId => !songs.some(song => song.annSongId === songId)).map(songId =>
                        <button key={songId} className="btn btn-sm btn-outline-danger ms-1" onClick={() => remove(songId)}>Remove #{songId}</button>)}</p>}
                <GroupedSongs context="playlist" songList={songs} remove={remove} />
            </div>
        </div>
        {editing && <PlaylistCreateModal playlist={playlist} close={() => setEditing(false)} />}
    </>;
}
