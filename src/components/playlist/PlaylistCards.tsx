import { useMessages } from "../../services/preferences";
import CreatePlaylistButton from "./CreatePlaylistButton";
import { Link } from "react-router-dom";
import type { PlaylistTypeWithListenedCount } from "../../services/database/useDexieDB";
import { deletePlaylist, moveList } from "../../services/database/playlists";
import { notify } from "../../services/feedback";
import { player } from "../../services/player";

const defaultCover = import.meta.env.BASE_URL + "logo.png";

export function Cover({ url, artwork }: { url: string; artwork?: string[] }) {
    if (!url && artwork?.length) return <div className="playlist-cover rounded-3 overflow-hidden d-grid"
        style={{ gridTemplateColumns: artwork.length > 1 ? "1fr 1fr" : "1fr", gridAutoRows: "1fr" }}>
        {artwork.map((src, i) => <img key={src} src={src} alt="" referrerPolicy="no-referrer" loading="lazy"
            className="w-100 h-100 object-fit-cover" style={{ minHeight: 0, minWidth: 0, gridColumn: i === 2 && artwork.length === 3 ? "span 2" : undefined }}
            onError={e => { if (!e.currentTarget.src.endsWith(defaultCover)) e.currentTarget.src = defaultCover; }} />)}
    </div>;
    return <img className="playlist-cover rounded-3" src={url || defaultCover} alt="" loading="lazy"
        referrerPolicy="no-referrer" onError={e => { if (!e.currentTarget.src.endsWith(defaultCover)) e.currentTarget.src = defaultCover; }} />;
}

export default function PlaylistCards({ playlists, manual, compact = false }: { playlists: PlaylistTypeWithListenedCount[]; compact?: boolean; manual?: boolean }) {
    const t = useMessages();
    if (!playlists.length) return <p className="text-body-secondary mb-0">{t.noPlaylists} <CreatePlaylistButton link label={t.firstPlaylist} /></p>;
    return <div className="playlist-grid">
        {playlists.map((playlist, i) => <article key={playlist.id}>
            <Link className="text-decoration-none text-body" to={"/playlist/" + playlist.id}>
                <Cover url={playlist.thumbnail} artwork={playlist.artwork} />
                <h3 className="h6 text-truncate mt-2 mb-1" title={playlist.title}>{playlist.pinned && <i className="bi bi-pin-angle-fill me-1" aria-label={t.pinList} />}{playlist.title}</h3>
            </Link>
            {playlist.category && <small className="d-block text-truncate">{playlist.category}</small>}
            <small className="playlist-counts text-body-secondary">
                <span>{t.songCount(playlist.songsCollections.length)}</span>
                <span>{t.playCount(playlist.listenedCount)}</span>
            </small>
            <div className="d-flex mt-2 gap-1">
                <button className="btn btn-sm btn-accent flex-fill" disabled={!playlist.songsCollections.length}
                    onClick={() => player.playCollection(playlist.songsCollections, playlist.id)}>{t.play}</button>
                <Link className="btn btn-sm btn-outline-secondary flex-fill" to={"/playlist/" + playlist.id}>{t.show}</Link>
                {!compact && <button className="btn btn-sm btn-outline-danger" title={t.deletePlaylist} aria-label={t.delete + " " + playlist.title}
                    onClick={() => deletePlaylist(playlist).catch(() => notify(t.deleteError))}><i className="bi bi-trash" /></button>}
            </div>
            {manual && playlists.length > 1 && <div className="d-flex gap-2 mt-1">
                {[-1, 1].map(delta => <button key={delta} disabled={!playlists[i + delta]} className="btn btn-sm btn-link text-secondary"
                    aria-label={(delta < 0 ? t.moveUp : t.moveDown) + " " + playlist.title}
                    onClick={() => moveList(playlist.id!, delta).catch(() => notify(t.saveError))}>
                    <i className={delta < 0 ? "bi bi-arrow-up" : "bi bi-arrow-down"} /></button>)}
            </div>}
        </article>)}
    </div>;
}
