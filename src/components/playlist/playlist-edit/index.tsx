import { secondToTimer } from "../../../services/mediaSources";
import AniSongApi from "../../../services/infra/AniSong/AniSongApi";
import { useMessages } from "../../../services/preferences";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { library } from "../../../services/database/useDexieDB";
import { deletePlaylist, exportPlaylist, movePlaylistSong, savePlaylist } from "../../../services/database/playlists";
import { player } from "../../../services/player";
import { notify } from "../../../services/feedback";
import { useResource } from "../../../services/resources";
import RequestStatus from "../../RequestStatus";
import PlaylistCreateModal from "../../modals/PlaylistCreateModal";
import GroupedSongs from "../../card/GroupedSongs";
import PageHeader from "../../PageHeader";
import { Cover } from "../PlaylistCards";

export default function PlaylistEditIndex() {
    const id = Number(useParams().idPlaylist);
    return <Edit key={id} id={id} />;
}

function Edit({ id }: { id: number }) {
    const t = useMessages();
    const navigate = useNavigate();
    const request = useRef<AbortController | null>(null);
    const [unresolved, setUnresolved] = useState<number[]>([]);
    useEffect(() => () => request.current?.abort(), [id]);
    const [busy, setBusy] = useState(false);
    const [editing, setEditing] = useState(false);
    const query = useResource(id, async () => {
        if (!Number.isSafeInteger(id) || id <= 0) return null;
        const playlist = await library.getPlaylist(id);
        if (!playlist) return null;
        const songs = await library.getSongsByIds(playlist.songsCollections);
        return { playlist, songs };
    }, true);
    if (query.data === null) return <p className="p-3">{t.playlistMissing} <Link to="/playlist">{t.openPlaylists}</Link></p>;
    if (!query.data) return <RequestStatus query={query} />;
    const { playlist, songs } = query.data;
    const missing = playlist.songsCollections.length - songs.length;

    const ids = songs.map(song => song.annSongId);
    async function refresh() {
        const controller = new AbortController();
        request.current?.abort();
        request.current = controller;
        const { signal } = controller;
        setBusy(true);
        setUnresolved([]);
        try {
            const wanted = new Set(playlist.songsCollections);
            const songsById = new Map<number, (typeof songs)[number]>();
            const api = AniSongApi(signal);
            for (let i = 0; i < playlist.songsCollections.length; i += 500) {
                const result = await api.fetchBySongIds(playlist.songsCollections.slice(i, i + 500));
                signal.throwIfAborted();
                for (const song of result) if (wanted.has(song.annSongId)) songsById.set(song.annSongId, song);
            }
            await library.putSongs([...songsById.values()], signal);
            signal.throwIfAborted();
            setUnresolved([...wanted].filter(key => !songsById.has(key)));
            notify(t.refreshed + " · " + songsById.size);
        } catch { if (!signal.aborted) notify(t.loadError); }
        finally { if (!signal.aborted) setBusy(false); }
    }

    function remove(songId: number) {
        library.removeSongFromPlaylist(id, songId).catch(() => notify(t.removeError));
    }
    return <>
        <PageHeader title={playlist.title}>
            <button className="btn btn-sm btn-accent" disabled={!songs.length} onClick={() => player.playCollection(playlist.songsCollections, id)}>{t.play}</button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(true)}><i aria-hidden="true" className="bi bi-pencil me-1" />{t.edit}</button>
            <button className="btn btn-sm btn-outline-secondary" disabled={!!missing} onClick={() => exportPlaylist(id).catch(error => notify(error.message))}>{t.backup}</button>
            <button className="btn btn-sm btn-outline-secondary" onClick={() =>
                savePlaylist(playlist.title, playlist.thumbnail, undefined, { title: playlist.title, ids: playlist.songsCollections }, playlist.description)
                    .then(newId => navigate("/playlist/" + newId)).catch(() => notify(t.saveError))}>{t.duplicateList}</button>
            <button className="btn btn-sm btn-outline-secondary" disabled={!ids.length} onClick={() => player.append(ids)}>{t.append}</button>
            <button className="btn btn-sm btn-outline-secondary" disabled={busy || !playlist.songsCollections.length} onClick={refresh}>{busy ? t.wait : t.refreshSongs}</button>
            <button className="btn btn-sm btn-outline-danger" onClick={() => deletePlaylist(playlist).then(deleted => {
                if (deleted) navigate("/playlist", { replace: true });
            }).catch(() => notify(t.deleteError))}>{t.delete}</button>
        </PageHeader>
        <div className="row g-3">
            <aside className="col-md-3 text-center">
                <Cover url={playlist.thumbnail} artwork={playlist.artwork} />
                <p className="text-body-secondary mt-2">{t.songCount(songs.length)} · {t.playCount(playlist.listenedCount)}</p>
                <p>{t.Duration} · {secondToTimer(songs.reduce((sum, song) => sum + (song.songLength || 0), 0))}</p>
                <p className="text-break">{playlist.description}</p>
                {(["createdAt", "updatedAt"] as const).map(key => playlist[key] && <small className="d-block" key={key}>
                    {t[key]} · {new Date(playlist[key]).toLocaleString(t.locale)}
                </small>)}
            </aside>
            <div className="col-md-9">
                {!!unresolved.length && <p role="status" className="alert alert-warning">{t.noResultIds} {unresolved.join(", ")}</p>}
                {missing > 0 && <p className="alert alert-warning">{t.missingCount(missing)} {t.noBackup}
                    {playlist.songsCollections.filter(songId => !songs.some(song => song.annSongId === songId)).map(songId =>
                        <button key={songId} className="btn btn-sm btn-outline-danger ms-1" onClick={() => remove(songId)}>{t.remove} {songId}</button>)}</p>}
                <GroupedSongs key={id} playlistId={id} move={(from, to) => movePlaylistSong(id, from, to).catch(() => notify(t.saveError))}
                    context="playlist" songList={songs} remove={remove} />
            </div>
        </div>
        {editing && <PlaylistCreateModal playlist={playlist} close={() => setEditing(false)} />}
    </>;
}
