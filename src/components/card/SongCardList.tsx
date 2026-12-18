import Windowed from "../Windowed";
import DownloadAudio from "./DownloadAudio";
import { useContext } from "react";
import { Membership, type Selection } from "./membership";
import { toggleFavorite } from "../../services/database/playlists";
import { notify } from "../../services/feedback";
import MoveTrack, { type Move } from "./MoveTrack";
import { seasonText, songTypeText } from "../../i18n";
import { useMessages } from "../../services/preferences";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { JsonSong, Person } from "../../services/infra/AniSong/iAniSongApi";
import { player } from "../../services/player";
import { secondToTimer } from "../../services/mediaSources";
import PlaylistAddModal from "../modals/PlaylistAddModal";

export type SongListProps = { selection?: Selection; move?: Move; songList: JsonSong[]; details?: (index: number) => string; remove?: (id: number) => void };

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

function SongRow({ song, add, remove, detail, move, selection }: {
    selection?: Selection;
    detail?: string;
    move?: Move;
    song: JsonSong;
    add: () => void;
    remove?: (id: number) => void;
}) {
    const t = useMessages();
    const { inPlaylist, inQueue, favorites } = useContext(Membership);
    const id = song.annSongId;
    const target = "music-name-" + song.annSongId;
    return <>
        <div className="d-flex align-items-center">
            {selection && <input className="form-check-input ms-2" type="checkbox" aria-label={song.songName}
                checked={selection.ids.has(id)} onChange={() => selection.toggle(id)} />}
            {move && !selection && <MoveTrack id={song.annSongId} move={move} />}
            <button className="btn play-now px-3 border-end rounded-0" aria-label={t.play + " " + song.songName}
                onClick={event => {
                    if (event.detail) event.currentTarget.blur();
                    player.playCollection([song.annSongId]);
                }}><i className="bi bi-play-fill" /></button>
            <button className="btn flex-grow-1 text-truncate text-start px-2" data-bs-toggle="collapse" data-bs-target={"#" + target}>
                {detail && <small className="recap-detail d-block text-truncate" title={detail}>{detail}</small>}
                {favorites.has(id) && <i className="bi bi-heart-fill me-1" title={t.favorite} />}
                {inQueue.has(id) && <i className="bi bi-music-note-list me-1" title={t.inQueue} />}
                {inPlaylist.has(id) && <i className="bi bi-collection-play me-1" title={t.inPlaylist} />}
                {song.songName} <small className="text-body-secondary">· {song.songArtist}</small>
            </button>
            <small className="text-body-secondary px-2">{song.songLength ? secondToTimer(song.songLength) : "–"}</small>
            <DownloadAudio song={song} />
            <div className="dropdown">
                <button className="btn px-3 border-start rounded-0" aria-label={t.songOptions} data-bs-toggle="dropdown"><i className="bi bi-three-dots" /></button>
                <ul className="dropdown-menu dropdown-menu-end">
                    <li><button className="dropdown-item" onClick={() => player.add(song.annSongId, true)}><i className="bi bi-node-plus me-2" aria-hidden="true" />{t.playNext}</button></li>
                    <li><button className="dropdown-item" onClick={() => player.add(song.annSongId)}><i className="bi bi-music-note-list me-2" aria-hidden="true" />{t.addQueue}</button></li>
                    <li><button className="dropdown-item" aria-pressed={favorites.has(id)}
                        onClick={() => toggleFavorite(id).catch(() => notify(t.saveError))}>
                        <i aria-hidden="true" className={favorites.has(id) ? "bi bi-heart-fill me-2" : "bi bi-heart me-2"} />{t.favorite}
                    </button></li>
                    <li><button className="dropdown-item" onClick={add}><i className="bi bi-plus-circle me-2" aria-hidden="true" />{t.addPlaylist}</button></li>
                    <li><button className="dropdown-item" data-bs-toggle="collapse" data-bs-target={"#" + target}><i className="bi bi-info-circle me-2" aria-hidden="true" />{t.songInfo}</button></li>
                    {remove && <li><button className="dropdown-item text-danger" onClick={() => remove(song.annSongId)}><i className="bi bi-dash-circle me-2" aria-hidden="true" />{t.removePlaylist}</button></li>}
                </ul>
            </div>
        </div>
        <div className="collapse table-responsive" id={target}>
            <table className="table table-striped table-hover mb-0" style={{ fontSize: "10pt" }}>
                <tbody>
                    <tr>
                        <th className="py-1">{t.name}</th>
                        <td className="py-1" colSpan={3}>{song.songName}</td>
                    </tr>
                    <tr>
                        <th className="py-1">{t.info}</th>
                        <td className="py-1">{songTypeText(song.songType, t)}</td>
                        <td className="py-1">{seasonText(song.animeVintage, t)}</td>
                        <td className="py-1">{secondToTimer(song.songLength)}</td>
                    </tr>
                    <tr>
                        <th className="py-1">{t.Anime}</th>
                        <td className="py-1" colSpan={3}>
                            <ul className="list-unstyled mb-0">
                                <li>{t.english} · <Link to={"/anime/" + song.annId}>{song.animeENName}</Link></li>
                                <li>{t.japanese} · <Link to={"/anime/" + song.annId}>{song.animeJPName}</Link></li>
                            </ul>
                        </td>
                    </tr>
                    <tr>
                        <th className="py-1">{t.artists}</th>
                        <td className="py-1" colSpan={3}>
                            <Credits people={song.artists} />
                        </td>
                    </tr>
                    <tr>
                        <th className="py-1">{t.composers}</th>
                        <td className="py-1" colSpan={3}>
                            <Credits people={song.composers} />
                        </td>
                    </tr>
                    <tr>
                        <th className="py-1">{t.arrangers}</th>
                        <td className="py-1" colSpan={3}>
                            <Credits people={song.arrangers} />
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </>;
}

export default function SongCardList({ songList, remove, details, move, selection }: SongListProps) {
    const [selected, setSelected] = useState<JsonSong>();
    return <>
        <Windowed count={songList.length} height={details ? 68 : 42}>{(start, end) => <ul className="list-group">
            {songList.slice(start, end).map((song, index) => <li data-track={song.annSongId} key={song.annSongId} className="list-group-item p-0">
                <SongRow selection={selection} move={move} song={song} detail={details?.(start + index)} add={() => setSelected(song)} remove={remove} />
            </li>)}
        </ul>}</Windowed>
        {selected && <PlaylistAddModal song={selected} close={() => setSelected(undefined)} />}
    </>;
}
