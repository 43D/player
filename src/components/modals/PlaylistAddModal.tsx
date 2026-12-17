import { useEffect, useState } from "react";
import type { ApisProps } from "../../App";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import type { PlaylistTypeWithListenedCount } from "../../services/database/useDexieDB";
import { useNavigate } from "react-router-dom";

type Props = {
    apis: ApisProps;
};

const PlaylistAddModal = ({ apis }: Props) => {
    const navigate = useNavigate();
    const [song, setSong] = useState<JsonSong>();
    const [playlists, setPlaylists] = useState<PlaylistTypeWithListenedCount[]>([]);
    const [selectedPlaylistId, setSelectedPlaylistId] = useState<number>();
    const [finished, setFinished] = useState<boolean>(false);

    useEffect(() => {
        window.addEventListener("addPlaylistModal", addPlaylistModal);
        return () => {
            window.removeEventListener("addPlaylistModal", addPlaylistModal);
        };
    }, []);

    const addPlaylistModal = (event: CustomEvent<JsonSong>) => {
        setFinished(false);
        setSong(event.detail)
        updatePlaylists();
    };

    const updatePlaylists = () => apis.dexieDB.getAllPlaylists()
        .then(setPlaylists)
        .catch((error) => {
            console.error("Error fetching playlists:", error);
        });

    const addSongToSelectedPlaylist = () => {
        if (selectedPlaylistId && song) {
            apis.dexieDB.addSongToPlaylist(selectedPlaylistId, song.annSongId);
            setFinished(true);
        }
    };

    return (<>
        <div className="modal fade" id="playlist-add" tabIndex={-1} aria-labelledby="playlist-add-label" aria-hidden="true">
            <div className="modal-dialog modal-lg">
                <div className="modal-content ">
                    <div className="modal-header">
                        <h1 className="modal-title fs-5" id="playlist-add-label">Add to Playlist</h1>
                        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div className="modal-body">
                        {playlists.length === 0 &&
                            <div className="d-flex justify-content-center align-items-center w-100">
                                <div className="alert alert-info" role="alert">
                                    <h4 className="alert-heading">Offline</h4>
                                    <p>It seems No playlists available. Create a new playlist first.</p>
                                    <button className="btn btn-sm btn-outline-light" data-bs-dismiss="modal" onClick={() => navigate("/playlist")}>Open Playlists</button>
                                </div>
                            </div>
                        }
                        {song && <div className="mb-3">
                            <h5>{song.songName}</h5>
                            <p className="text-secondary">{song.songArtist}</p>
                        </div>}
                        {playlists.length > 0 && <>
                            <p>Select a playlist to add the song to:</p>
                            <div className="d-flex  input-group-sm gap-2">
                                <select className="form-select pe-0" name="playlist" disabled={finished} value={selectedPlaylistId} onChange={(e) => setSelectedPlaylistId(Number(e.target.value))}>
                                    <option value="">Select a playlist</option>
                                    {playlists.map((playlist) => (
                                        <option key={playlist.id} value={playlist.id}>
                                            {playlist.title} ({playlist.listenedCount})
                                        </option>
                                    ))}
                                </select>
                                <button className="btn card-click btn-sm btn-outline-light d-flex align-items-center gap-2" disabled={finished} onClick={addSongToSelectedPlaylist}>
                                    <i className="bi bi-plus" /> Add
                                </button>
                            </div>
                        </>}
                        <div>
                            {finished && <div className="alert alert-success mt-2" role="alert">
                                Song added to playlist successfully!
                            </div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </>);
}

export default PlaylistAddModal;