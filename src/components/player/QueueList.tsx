import { Link } from "react-router-dom";
import { library } from "../../services/database/useDexieDB";
import { player, usePlayback } from "../../services/player";
import { useResource } from "../../services/resources";
import CreatePlaylistButton from "../playlist/CreatePlaylistButton";
import RequestStatus from "../RequestStatus";

export default function QueueList({ close }: { close: () => void }) {
    const { ids, current, paused } = usePlayback();
    const query = useResource(ids, () => library.getSongsByIds([...ids]));
    const songs = new Map(query.data?.map(song => [song.annSongId, song]));

    return <section className="container py-3">
        <div className="d-flex align-items-center mb-3 gap-2 flex-wrap">
            <h2 className="h4 m-0 me-auto">Queue · {ids.length}</h2>
            <CreatePlaylistButton source={{ title: "My queue", ids: ids.filter(id => songs.has(id)) }} label="Save as playlist" />
            <button className="btn btn-sm btn-outline-secondary" disabled={ids.length < 2} onClick={() => player.shuffle()}>Shuffle</button>
            <button className="btn btn-sm btn-outline-danger" disabled={!ids.length} onClick={() => player.clear()}>Clear queue</button>
            <button className="btn-close" aria-label="Close queue" onClick={close} />
        </div>
        {!ids.length ? <p className="text-body-secondary">Your queue is empty. Choose a song to start playing.</p> :
            <RequestStatus query={query} />}
        {query.data && songs.size < ids.length && <p className="small text-body-secondary">Unavailable tracks are excluded when saving this queue.</p>}
        {query.data && <ol className="list-group">
            {ids.map((id, index) => {
                const song = songs.get(id);
                const selected = current === id;
                return <li key={id} aria-current={selected ? "true" : undefined}
                    className={`list-group-item d-flex align-items-center gap-3 ${selected ? "current-track" : ""}`}>
                    <button className="btn p-1" disabled={!song}
                        aria-label={song ? (selected && !paused ? "Pause " : "Play ") + song.songName : "Unavailable track"}
                        onClick={() => selected ? player.toggle() : player.select(id)}>
                        <i className={selected && !paused ? "bi bi-pause-fill" : "bi bi-play-fill"} />
                    </button>
                    <div className="flex-grow-1 text-truncate">
                        {index + 1}. {song?.songName ?? "Unavailable track"}
                        {song && <div className="small text-truncate">{song.songArtist} · <Link className="link-body-emphasis" to={"/anime/" + song.annId}>{song.animeENName || song.animeJPName}</Link></div>}
                    </div>
                    {!selected && <button className="btn btn-sm" title="Play next" aria-label="Play next" onClick={() => player.add(id, true)}><i className="bi bi-node-plus" /></button>}
                    <button className="btn btn-sm" aria-label="Remove from queue" title="Remove from queue" onClick={() => player.remove(id)}><i className="bi bi-x-lg" /></button>
                </li>;
            })}
        </ol>}
    </section>;
}
