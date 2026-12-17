import { Link } from "react-router-dom";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import type { iMediaDispatchEvent } from "../../services/events/MediaDispatchEvent";
import { secondToTimer } from "../player/PlayerController";

type ListProps = {
    song: JsonSong;
    mediaDispatchEvent: iMediaDispatchEvent;
    counts?: number;
}

const CardList = ({ song, mediaDispatchEvent }: ListProps) => (<>
    <div className="d-flex flex-row align-items-center justify-content-between">
        <div className="border-end d-flex align-items-center">
            <button className="btn card-click w-100 play-now px-3" onClick={() => mediaDispatchEvent.playSongNow(song.annSongId)}>
                <i className="bi bi-play"></i>
            </button>
        </div>
        <div className="justify-content-start flex-grow-1 align-items-center song-title-overflow px-2" data-bs-toggle="collapse" data-bs-target={`#music-name-${song.annSongId}`}>
            {song.songName} - <span className="text-secondary" style={{ fontSize: "10pt" }}>{song.songArtist}</span>
        </div>
        <div className="d-flex align-items-center justify-content-end">
            <div className="border-end pe-3">
                <span className="text-secondary" style={{ fontSize: "10pt" }}>{secondToTimer(song.songLength)}</span>
            </div>
            <button className="btn card-click w-100 px-3" data-bs-toggle="dropdown" aria-expanded="false">
                <i className="bi bi-three-dots"></i>
            </button>
            <ul className="dropdown-menu z-index-1035">
                <li>
                    <button className="w-100 btn btn-outline-light border-0 px-2 text-start card-click" onClick={() => mediaDispatchEvent.addQueue(song.annSongId)}>
                        <i className="bi bi-collection"></i> Add to Play queue
                    </button>
                </li>
                <li>
                    <button className="w-100 btn btn-outline-light border-0 px-2 text-start card-click" data-bs-toggle="modal" data-bs-target="#playlist-add" onClick={() => mediaDispatchEvent.addPlaylistModal(song)}>
                        <i className="bi bi-journal-plus"></i> Add to a PlayList
                    </button>
                </li>
                <li data-bs-toggle="collapse" data-bs-target={`#music-name-${song.annSongId}`}>
                    <button className="dropdown-item w-100 btn btn-outline-light border-0 px-2 text-start card-click">
                        <i className="bi bi-collection"></i> Song information
                    </button>
                </li>
            </ul>
        </div>
    </div>
    <div className="collapse" id={`music-name-${song.annSongId}`}>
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
                        {song.artists.map((item) => (
                            <span className='me-2' key={item.id}>
                                <Link to={"/artist/" + item.id}>{item.names.join("; ")}</Link>
                            </span>
                        ))}
                    </td>
                </tr>
                <tr>
                    <th className="py-1">Composers</th>
                    <td className="py-1" colSpan={3}>
                        {song.composers.map((item) => (
                            <span className='me-2' key={item.id}>
                                <Link to={"/artist/" + item.id}>{item.names.join("; ")}</Link>
                            </span>
                        ))}
                    </td>
                </tr>
                <tr>
                    <th className="py-1">Arrangers</th>
                    <td className="py-1" colSpan={3}>
                        {song.arrangers.map((item) => (
                            <span className='me-2' key={item.id}>
                                <Link to={"/artist/" + item.id}>{item.names.join("; ")}</Link>
                            </span>
                        ))}
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</>);

type Props = {
    songList: JsonSong[];
    mediaDispatchEvent: iMediaDispatchEvent;
};

const SongCardList = ({ songList, mediaDispatchEvent }: Props) => (
    <div>
        <ul className="list-group">
            {songList.map((song) => (
                <li key={song.annSongId} className="list-group-item p-0">
                    <CardList song={song} mediaDispatchEvent={mediaDispatchEvent} />
                </li>
            ))}
        </ul>
    </div>
);

export default SongCardList