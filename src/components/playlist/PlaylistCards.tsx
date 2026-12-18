import { useMessages } from "../../services/preferences";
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
    const t = useMessages();
    if (!playlists.length) return <p className="text-body-secondary mb-0">{t.noPlaylists} <CreatePlaylistButton link label={t.firstPlaylist} /></p>;
    return <div className="playlist-grid">
        {playlists.map(playlist => <article key={playlist.id}>
            <Link className="text-decoration-none text-body" to={"/playlist/" + playlist.id}>
                <Cover url={playlist.thumbnail} />
                <h3 className="h6 text-truncate mt-2 mb-1" title={playlist.title}>{playlist.title}</h3>
            </Link>
            <small className="text-body-secondary">{t.songCount(playlist.songsCollections.length)} · {t.playCount(playlist.listenedCount)}</small>
            <div className="d-flex mt-2 gap-1">
                <button className="btn btn-sm btn-accent flex-fill" disabled={!playlist.songsCollections.length}
                    onClick={() => player.playCollection(playlist.songsCollections, playlist.id)}>{t.play}</button>
                <Link className="btn btn-sm btn-outline-secondary flex-fill" to={"/playlist/" + playlist.id}>{t.show}</Link>
                {!compact && <button className="btn btn-sm btn-outline-danger" title={t.deletePlaylist} aria-label={t.delete + " " + playlist.title}
                    onClick={() => deletePlaylist(playlist).catch(() => notify(t.deleteError))}><i className="bi bi-trash" /></button>}
            </div>
        </article>)}
    </div>;
}
