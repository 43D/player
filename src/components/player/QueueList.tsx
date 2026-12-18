import Windowed from "../Windowed";
import DownloadAudio from "../card/DownloadAudio";
import { secondToTimer } from "../../services/mediaSources";
import MoveTrack from "../card/MoveTrack";
import { useConfig, useMessages } from "../../services/preferences";
import { useState, useEffect } from "react";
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
    const { japaneseTitles } = useConfig();
    const [adding, setAdding] = useState<JsonSong>();
    const [filter, setFilter] = useState("");
    const [checked, setChecked] = useState<number[]>([]);
    const { session, ids, current, paused, time, canUndo } = usePlayback();
    const query = useResource([...ids].sort((a, b) => a - b).join(","), () => library.getSongsByIds([...ids]));
    const songs = new Map(query.data?.map(song => [song.annSongId, song]));

    const needle = filter.trim().toLocaleLowerCase();
    const visible = ids.map((id, index) => ({ id, index })).filter(({ id }) => {
        const song = songs.get(id);
        return !needle || [song?.songName, song?.songArtist, song?.animeENName, song?.animeJPName]
            .some(value => value?.toLocaleLowerCase().includes(needle));
    });
    const marked = checked.filter(id => ids.includes(id));
    const durations = ids.map(id => songs.get(id)?.songLength || 0);
    const sum = (times: number[]) => times.reduce((total, length) => total + length, 0);
    const position = current ? ids.indexOf(current) : 0;
    const ready = !!query.data;
    useEffect(() => {
        if (ready) document.querySelector("ol .current-track")?.scrollIntoView({ block: "nearest" });
    }, [ready]);

    return <section className="container py-3">
        <div className="d-flex align-items-center mb-3 gap-2 flex-wrap">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={close}>
                <i aria-hidden="true" className="bi bi-arrow-left me-1" />{t.closeQueue}
            </button>
            <h2 className="h4 m-0 me-auto">{t.queue} · {ids.length}</h2>
            {canUndo && <button className="btn btn-sm btn-outline-secondary" onClick={() => player.undo()}>{t.undo}</button>}
            <CreatePlaylistButton source={{ title: t.myQueue, ids: ids.filter(id => songs.has(id)) }} label={t.saveQueue} />
            <button className="btn btn-sm btn-outline-secondary" disabled={ids.length < 2} onClick={() => player.shuffle()}>{t.shuffle}</button>
            <button className="btn btn-sm btn-outline-danger" disabled={!ids.length} onClick={() => player.clear()}>{t.clearQueue}</button>
        </div>
        {!!session?.length && <details className="mb-2">
            <summary>{t.sessionHistory} · {session.length}</summary>
            <ol className="overflow-auto mt-2" style={{ maxHeight: 210 }}>
                {session.map((song, i) => <li key={i}>
                    <button className="btn btn-link p-0 text-start" onClick={() => ids.includes(song.annSongId)
                        ? player.select(song.annSongId) : player.add(song.annSongId)}>{song.songName} · {song.songArtist}</button>
                </li>)}
            </ol>
        </details>}
        {!!ids.length && <div className="d-flex gap-2 mb-2">
            <input type="search" className="form-control form-control-sm" aria-label={t.queueSearch}
                placeholder={t.queueSearch} value={filter} onChange={e => setFilter(e.target.value)} />
            {!!marked.length && <button className="btn btn-sm btn-outline-danger text-nowrap"
                onClick={() => { player.removeMany(marked); setChecked([]); }}>{t.removeMarked} ({marked.length})</button>}
        </div>}
        {ready && !!ids.length && <p className="small text-body-secondary">{t.total} · {secondToTimer(sum(durations))}
            {" · "}{t.timeLeft} · {secondToTimer(sum(durations.slice(position)) - time)}</p>}
        {!ids.length ? <p className="text-body-secondary">{t.emptyQueue}</p> :
            <RequestStatus query={query} />}
        {query.data && songs.size < ids.length && <p className="small text-body-secondary">{t.excludeQueue}</p>}
        {query.data && <Windowed count={visible.length} height={63} pinned={visible.findIndex(row => row.id === current)}>{(start, end) =>
            <ol className="list-group" start={start + 1}>
            {visible.slice(start, end).map(({ id, index }) => {
                const song = songs.get(id);
                const selected = current === id;
                return <li key={id} data-track={id} aria-current={selected ? "true" : undefined}
                    className={`list-group-item d-flex align-items-center gap-1 gap-md-3 px-2 px-md-3 ${selected ? "current-track" : ""}`}>
                    <input type="checkbox" className="form-check-input mt-0 flex-shrink-0" checked={marked.includes(id)}
                        aria-label={t.selectTrack + " " + (song?.songName ?? id)}
                        onChange={e => setChecked(e.target.checked ? [...marked, id] : marked.filter(x => x !== id))} />
                    {!needle && ids.length > 1 && <MoveTrack id={id} move={(from, to) => player.move(from, to)} />}
                    <button className="btn p-1" disabled={!song}
                        aria-label={song ? (selected && !paused ? t.pause : t.play) + " " + song.songName : t.unavailable}
                        onClick={() => selected ? player.toggle() : player.select(id)}>
                        <i className={selected && !paused ? "bi bi-pause-fill" : "bi bi-play-fill"} />
                    </button>
                    <div className="flex-grow-1 text-truncate">
                        {index + 1}. {song?.songName ?? t.unavailable}
                        {song && <div className="small text-truncate">{durations[index] ? secondToTimer(durations[index]) : "–"} · {song.artists[0]
                            ? <Link className="link-body-emphasis" to={"/artist/" + song.artists[0].id}>{song.songArtist}</Link>
                            : song.songArtist} · <Link className="link-body-emphasis" to={"/anime/" + song.annId}>{(japaneseTitles && song.animeJPName) || song.animeENName || song.animeJPName}</Link></div>}
                    </div>
                    <div className="queue-actions gap-1 gap-md-3">
                        {song && <DownloadAudio song={song} />}
                        <button className="btn btn-sm flex-shrink-0" disabled={!song} title={t.addPlaylist} aria-label={t.addPlaylist}
                            onClick={() => setAdding(song)}><i aria-hidden="true" className="bi bi-plus-circle" />
                            <span className="d-none d-lg-inline ms-1">{t.addPlaylist}</span>
                        </button>
                        {!selected && <button className="btn btn-sm" title={t.playNext} aria-label={t.playNext} onClick={() => player.add(id, true)}><i className="bi bi-node-plus" /></button>}
                        <button className="btn btn-sm" aria-label={t.removeQueue} title={t.removeQueue} onClick={() => player.remove(id)}><i className="bi bi-x-lg" /></button>
                    </div>
                </li>;
            })}
        </ol>}</Windowed>}
        {adding && <PlaylistAddModal song={adding} close={() => setAdding(undefined)} />}
    </section>;
}
