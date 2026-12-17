import { seasonText, songTypeText } from "../../i18n";
import { useMessages } from "../../services/preferences";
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
    const t = useMessages();
    const target = "music-name-" + song.annSongId;
    return <>
        <div className="d-flex align-items-center">
            <button className="btn play-now px-3 border-end rounded-0" aria-label={t.play + " " + song.songName}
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
                <button className="btn px-3 border-start rounded-0" aria-label={t.songOptions} data-bs-toggle="dropdown"><i className="bi bi-three-dots" /></button>
                <ul className="dropdown-menu dropdown-menu-end">
                    <li><button className="dropdown-item" onClick={() => player.add(song.annSongId, true)}>{t.playNext}</button></li>
                    <li><button className="dropdown-item" onClick={() => player.add(song.annSongId)}>{t.addQueue}</button></li>
                    <li><button className="dropdown-item" onClick={add}>{t.addPlaylist}</button></li>
                    <li><button className="dropdown-item" data-bs-toggle="collapse" data-bs-target={"#" + target}>{t.songInfo}</button></li>
                    {remove && <li><button className="dropdown-item text-danger" onClick={() => remove(song.annSongId)}>{t.removePlaylist}</button></li>}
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
