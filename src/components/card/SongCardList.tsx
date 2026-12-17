import { useState } from "react";
import { Link } from "react-router-dom";
import type { JsonSong, Person } from "../../services/infra/AniSong/iAniSongApi";
import { player } from "../../services/player";
import { secondToTimer } from "../../services/mediaSources";
import PlaylistAddModal from "../modals/PlaylistAddModal";

export type SongListProps = { songList: JsonSong[]; details?: (index: number) => string; remove?: (id: number) => void };

function Credits({ people }: { people: Person[] }) {
    return people.map(person => <span className="me-2" key={person.id}>
        <Link to={"/artist/" + person.id}>{person.names.join("; ")}</Link>
        {!!person.members?.length && <span className="small"> (
            {person.members.map((member, index) => <span key={member.id}>
                {index > 0 && ", "}<Link to={"/artist/" + member.id}>{member.names.join("; ")}</Link>
            </span>)})
        </span>}
    </span>);
}

function SongRow({ song, add, remove, detail }: {
    detail?: string;
    song: JsonSong;
    add: () => void;
    remove?: (id: number) => void;
}) {
    const target = "music-name-" + song.annSongId;
    return <>
        <div className="d-flex align-items-center">
            <button className="btn play-now px-3 border-end rounded-0" aria-label={"Play " + song.songName}
                onClick={event => {
                    if (event.detail) event.currentTarget.blur();
                    player.playCollection([song.annSongId]);
                }}><i className="bi bi-play-fill" /></button>
            <button className="btn flex-grow-1 text-truncate text-start px-2" data-bs-toggle="collapse" data-bs-target={"#" + target}>
                {detail && <small className="recap-detail d-block text-truncate" title={detail}>{detail}</small>}
                {song.songName} <small className="text-body-secondary">· {song.songArtist}</small>
            </button>
            <small className="text-body-secondary px-2">{song.songLength ? secondToTimer(song.songLength) : "–"}</small>
            <div className="dropdown">
                <button className="btn px-3 border-start rounded-0" aria-label="Song options" data-bs-toggle="dropdown"><i className="bi bi-three-dots" /></button>
                <ul className="dropdown-menu dropdown-menu-end">
                    <li><button className="dropdown-item" onClick={() => player.add(song.annSongId, true)}>Play next</button></li>
                    <li><button className="dropdown-item" onClick={() => player.add(song.annSongId)}>Add to Play queue</button></li>
                    <li><button className="dropdown-item" onClick={add}>Add to a Playlist</button></li>
                    <li><button className="dropdown-item" data-bs-toggle="collapse" data-bs-target={"#" + target}>Song information</button></li>
                    {remove && <li><button className="dropdown-item text-danger" onClick={() => remove(song.annSongId)}>Remove from playlist</button></li>}
                </ul>
            </div>
        </div>
        <div className="collapse table-responsive" id={target}>
            <table className="table table-striped table-hover mb-0" style={{ fontSize: "10pt" }}>
                <tbody>
                    <tr>
                        <th className="py-1">Name</th>
                        <td className="py-1" colSpan={3}>{song.songName}</td>
                    </tr>
                    <tr>
                        <th className="py-1">Info.</th>
                        <td className="py-1">{song.songType}</td>
                        <td className="py-1">{song.animeVintage}</td>
                        <td className="py-1">{secondToTimer(song.songLength)}</td>
                    </tr>
                    <tr>
                        <th className="py-1">Anime</th>
                        <td className="py-1" colSpan={3}>
                            <ul className="list-unstyled mb-0">
                                <li>EN: <Link to={"/anime/" + song.annId}>{song.animeENName}</Link></li>
                                <li>JP: <Link to={"/anime/" + song.annId}>{song.animeJPName}</Link></li>
                            </ul>
                        </td>
                    </tr>
                    <tr>
                        <th className="py-1">Artists</th>
                        <td className="py-1" colSpan={3}>
                            <Credits people={song.artists} />
                        </td>
                    </tr>
                    <tr>
                        <th className="py-1">Composers</th>
                        <td className="py-1" colSpan={3}>
                            <Credits people={song.composers} />
                        </td>
                    </tr>
                    <tr>
                        <th className="py-1">Arrangers</th>
                        <td className="py-1" colSpan={3}>
                            <Credits people={song.arrangers} />
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </>;
}

export default function SongCardList({ songList, remove, details }: SongListProps) {
    const [selected, setSelected] = useState<JsonSong>();
    return <>
        <ul className="list-group">
            {songList.map((song, index) => <li key={song.annSongId} className="list-group-item p-0">
                <SongRow song={song} detail={details?.(index)} add={() => setSelected(song)} remove={remove} />
            </li>)}
        </ul>
        {selected && <PlaylistAddModal song={selected} close={() => setSelected(undefined)} />}
    </>;
}
