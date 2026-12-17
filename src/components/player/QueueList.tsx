import { useMessages } from "../../services/preferences";
import { useState } from "react";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import PlaylistAddModal from "../modals/PlaylistAddModal";
import { Link } from "react-router-dom";
import { library } from "../../services/database/useDexieDB";
import { player, usePlayback } from "../../services/player";
import { useResource } from "../../services/resources";
import CreatePlaylistButton from "../playlist/CreatePlaylistButton";
import RequestStatus from "../RequestStatus";

export default function QueueList({ close }: { close: () => void }) {
    const t = useMessages();
    const [adding, setAdding] = useState<JsonSong>();
    const { ids, current, paused } = usePlayback();
    const query = useResource(ids, () => library.getSongsByIds([...ids]));
    const songs = new Map(query.data?.map(song => [song.annSongId, song]));

    return <section className="container py-3">
        <div className="d-flex align-items-center mb-3 gap-2 flex-wrap">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={close}>
                <i aria-hidden="true" className="bi bi-arrow-left me-1" />{t.closeQueue}
            </button>
            <h2 className="h4 m-0 me-auto">{t.queue} · {ids.length}</h2>
            <CreatePlaylistButton source={{ title: t.myQueue, ids: ids.filter(id => songs.has(id)) }} label={t.saveQueue} />
            <button className="btn btn-sm btn-outline-secondary" disabled={ids.length < 2} onClick={() => player.shuffle()}>{t.shuffle}</button>
            <button className="btn btn-sm btn-outline-danger" disabled={!ids.length} onClick={() => player.clear()}>{t.clearQueue}</button>
        </div>
        {!ids.length ? <p className="text-body-secondary">{t.emptyQueue}</p> :
            <RequestStatus query={query} />}
        {query.data && songs.size < ids.length && <p className="small text-body-secondary">{t.excludeQueue}</p>}
        {query.data && <ol className="list-group">
            {ids.map((id, index) => {
                const song = songs.get(id);
                const selected = current === id;
                return <li key={id} aria-current={selected ? "true" : undefined}
                    className={`list-group-item d-flex align-items-center gap-1 gap-md-3 px-2 px-md-3 ${selected ? "current-track" : ""}`}>
                    <button className="btn p-1" disabled={!song}
                        aria-label={song ? (selected && !paused ? t.pause : t.play) + " " + song.songName : t.unavailable}
                        onClick={() => selected ? player.toggle() : player.select(id)}>
                        <i className={selected && !paused ? "bi bi-pause-fill" : "bi bi-play-fill"} />
                    </button>
                    <div className="flex-grow-1 text-truncate">
                        {index + 1}. {song?.songName ?? t.unavailable}
                        {song && <div className="small text-truncate">{song.songArtist} · <Link className="link-body-emphasis" to={"/anime/" + song.annId}>{song.animeENName || song.animeJPName}</Link></div>}
                    </div>
                    <button className="btn btn-sm flex-shrink-0" disabled={!song} title={t.addPlaylist} aria-label={t.addPlaylist}
                        onClick={() => setAdding(song)}><i aria-hidden="true" className="bi bi-plus-circle" />
                        <span className="d-none d-lg-inline ms-1">{t.addPlaylist}</span>
                    </button>
                    {!selected && <button className="btn btn-sm" title={t.playNext} aria-label={t.playNext} onClick={() => player.add(id, true)}><i className="bi bi-node-plus" /></button>}
                    <button className="btn btn-sm" aria-label={t.removeQueue} title={t.removeQueue} onClick={() => player.remove(id)}><i className="bi bi-x-lg" /></button>
                </li>;
            })}
        </ol>}
        {adding && <PlaylistAddModal song={adding} close={() => setAdding(undefined)} />}
    </section>;
}
