import CreatePlaylistButton from "./CreatePlaylistButton";
import { Link } from "react-router-dom";
import type { PlaylistTypeWithListenedCount } from "../../services/database/useDexieDB";
import { deletePlaylist } from "../../services/database/playlists";
import { notify } from "../../services/feedback";
import { player } from "../../services/player";

const defaultCover = import.meta.env.BASE_URL + "logo.png";

export function Cover({ url }: { url: string }) {
    return <img className="playlist-cover rounded-3" src={url || defaultCover} alt="" loading="lazy"
        referrerPolicy="no-referrer" onError={e => { if (!e.currentTarget.src.endsWith(defaultCover)) e.currentTarget.src = defaultCover; }} />;
}

export default function PlaylistCards({ playlists, compact = false }: { playlists: PlaylistTypeWithListenedCount[]; compact?: boolean }) {
    if (!playlists.length) return <p className="text-body-secondary">No playlists yet. <CreatePlaylistButton link label="Create your first playlist" /></p>;
    return <div className="playlist-grid">
        {playlists.map(playlist => <article key={playlist.id}>
            <Link className="text-decoration-none text-body" to={"/playlist/" + playlist.id}>
                <Cover url={playlist.thumbnail} />
                <h3 className="h6 text-truncate mt-2 mb-1" title={playlist.title}>{playlist.title}</h3>
            </Link>
            <small className="text-body-secondary">{playlist.songsCollections.length} {playlist.songsCollections.length === 1 ? "song" : "songs"} · {playlist.listenedCount} {playlist.listenedCount === 1 ? "play" : "plays"}</small>
            <div className="d-flex mt-2 gap-1">
                <button className="btn btn-sm btn-accent flex-fill" disabled={!playlist.songsCollections.length}
                    onClick={() => player.playCollection(playlist.songsCollections, playlist.id)}>Play</button>
                <Link className="btn btn-sm btn-outline-secondary flex-fill" to={"/playlist/" + playlist.id}>Show</Link>
                {!compact && <button className="btn btn-sm btn-outline-danger" title="Delete playlist" aria-label={"Delete " + playlist.title}
                    onClick={() => deletePlaylist(playlist).catch(() => notify("Could not delete playlist."))}><i className="bi bi-trash" /></button>}
            </div>
        </article>)}
    </div>;
}
