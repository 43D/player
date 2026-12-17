import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ApisProps } from '../../App';
import type { PlaylistTypeWithListenedCount } from '../../services/database/useDexieDB';

type Props = {
    apis: ApisProps;
};

type ConfigsType = {
    status: "LOADING" | "OK" | "FAILED";
};



const PlaylistIndex = ({ apis }: Props) => {
    const navigate = useNavigate();
    const [forcedUpdate, setForcedUpdate] = useState(0);
    const [playlists, setPlaylists] = useState<PlaylistTypeWithListenedCount[]>([]);
    const [configs, setConfigs] = useState<ConfigsType>({
        status: "LOADING"
    });

    useEffect(() => {
        window.addEventListener("createPlaylistFinished", updatePlaylists);

        return () => {
            window.removeEventListener("createPlaylistFinished", updatePlaylists);
        };
    }, []);

    const updatePlaylists = () => setForcedUpdate(prev => prev + 1);

    useEffect(() => {
        apis.dexieDB.getAllPlaylists()
            .then((playlists) => {
                setPlaylists(playlists);
                setConfigs({ status: "OK" });
            })
            .catch((error) => {
                console.error("Error fetching playlists:", error);
                setConfigs({ status: "FAILED" });
            });
    }, [forcedUpdate]);

    const playAll = (playlist: PlaylistTypeWithListenedCount) => {
        apis.mediaDispatchEvent.playCollectionNow(playlist.songsCollections);
        apis.dexieDB.updateListenedPlaylist(playlist.id || 0);
    };


    return (<>
        <div className='d-flex flex-column gap-0'>
            <div className='d-flex flex-column gap-0 sticky-top bg-dark border-bottom mb-2' style={{ zIndex: 1035, top: "43px" }}>
                <div className='d-flex flex-md-row column-gap-3 row-gap-0 flex-column align-items-start justify-content-start mb-2'>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-outline-light px-2 card-click' onClick={() => navigate(-1)}>
                            <i className="bi bi-chevron-left" />
                        </button>
                        <button className="btn btn-sm  btn-outline-light card-click" type='button' data-bs-toggle="modal" data-bs-target="#playlist-create" onClick={apis.mediaDispatchEvent.createPlaylistReset}>
                            <i className="bi bi-plus-lg me-2" />
                            Create Playlist
                        </button>
                        <button className="btn btn-sm  btn-outline-light card-click" >
                            <i className="bi bi-filetype-xml me-2" />
                            Import Playlist
                        </button>
                    </div>
                </div>
                {window.configs.disableTitles === false &&
                    <h3 className='mb-2'>Playlists</h3>
                }
            </div>
            <div className="col-12">
                {configs.status === "LOADING" &&
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="spinner-border text-light" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                }
                {configs.status === "OK" && <>
                    {(playlists.length === 0) &&
                        <div className="alert alert-info" role="alert">
                            <h4 className="alert-heading">No playlists found</h4>
                            <p>You haven't created any playlists yet. Click the "Create Playlist" button to get started.</p>
                        </div>
                    }
                    <div className="d-flex flex-wrap gap-0 justify-content-center justify-content-md-start">
                        {playlists.map((playlist) => (
                            <div className="col-6 mb-1 p-1" style={{ maxWidth: "165px" }} key={playlist.id}>
                                <div className="card p-0 border-0">
                                    <div className="card-header border-0 bg-transparent p-0">
                                        <div className="card-click w-100 d-flex justify-content-center align-items-center position-relative" style={{ height: "155px", overflow: "hidden" }} onClick={() => navigate("/playlist/" + playlist.id)}>
                                            <img className='rounded-3' src={playlist.thumbnail} style={{ maxHeight: "155px", width: "auto", maxWidth: "100%" }} alt={playlist.title} />
                                            <div className="position-absolute bottom-0 end-0 d-flex column-gap-2 px-2 py-1 text-white rounded-top rounded-end-0 bg-body" style={{ fontSize: "0.875em" }}>
                                                <span>
                                                    {playlist.songsCollections.length}
                                                    <i className="bi bi-music-note-beamed ms-1" />
                                                </span>
                                                <span>
                                                    {playlist.listenedCount}
                                                    <i className="bi bi-eye ms-1" />
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="card-body p-0">
                                        <h5 className="card-title song-title-overflow card-click mb-1">{playlist.title}</h5>
                                        <div className='d-flex gap-1'>
                                            <button className="btn btn-sm btn-light mt-1 w-100 card-click" onClick={() => playAll(playlist)}>
                                                <i className="bi bi-play me-1" />
                                                Play
                                            </button>
                                            <button className="btn btn-sm btn-outline-light mt-1 w-100 card-click" onClick={() => navigate("/playlist/" + playlist.id)}>
                                                <i className="bi bi-pencil-square me-1" />
                                                Show
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>}
                {configs.status === "FAILED" &&
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="alert alert-danger" role="alert">
                            <h4 className="alert-heading">Error</h4>
                            <p>It seems that there was an error fetching the playlists. Please try again later.</p>
                            <button className="btn btn-sm btn-outline-light card-click" onClick={updatePlaylists}>Try again</button>
                        </div>
                    </div>
                }
            </div>
        </div>
    </>);
};

export default PlaylistIndex;
