import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { JsonSong } from '../../../services/infra/AniSong/iAniSongApi';
import type { ApisProps } from '../../../App';
import SongCardList from '../../card/SongCardList';
import type { PlaylistTypeWithListenedCount } from '../../../services/database/useDexieDB';

type Props = {
    apis: ApisProps;
};

type ConfigsType = {
    filter: "ALL" | "SONG" | "ANIME" | "ARTIST";
    status: "LOADING" | "FAILED" | "OK" | "OUT";
};

type SongListType = {
    [key: string]: JsonSong[];
};

const PlaylistEditIndex = ({ apis }: Props) => {
    const navigate = useNavigate();
    const { idPlaylist: idPlaylistParam } = useParams<string>();
    const [songsBase, setSongsBase] = useState<JsonSong[]>([]);
    const [playlist, setPlaylist] = useState<PlaylistTypeWithListenedCount>();
    const [forcedUpdate, setForcedUpdate] = useState<number>(0);
    const [configs, setConfigs] = useState<ConfigsType>({
        filter: "ALL",
        status: "LOADING"
    });

    const songs: SongListType = useMemo(() => {
        const base: SongListType = {
            "ALL": songsBase
        }

        if (songsBase.length === 0)
            return base;

        if (configs.filter === "ALL")
            return base;

        if (configs.filter === "SONG") {
            const groups: SongListType = {};
            songsBase.forEach((item) => {
                const initialLetter = item.songName.charAt(0).toUpperCase();
                if (!groups[initialLetter])
                    groups[initialLetter] = [];
                groups[initialLetter].push(item);
            });

            return Object.keys(groups)
                .sort()
                .reduce<SongListType>((orderedBase, key) => {
                    orderedBase[key] = groups[key];
                    return orderedBase;
                }, {});
        }

        if (configs.filter === "ANIME") {
            const groups: SongListType = songsBase.reduce((acc: { [x: string]: any[]; }, obj: JsonSong) => {
                const key = String(obj.annId);
                if (!acc[key]) {
                    acc[key] = [];
                }
                acc[key].push(obj);
                return acc;
            }, {});

            return Object.entries(groups)
                .sort(([, a], [, b]) => a[0].animeENName.localeCompare(b[0].animeENName))
                .reduce<SongListType>((orderedBase, [_, value]) => {
                    orderedBase[value[0].animeENName] = value;
                    return orderedBase;
                }, {});
        }

        if (configs.filter === "ARTIST") {
            const groupSong: SongListType = {};
            songsBase.forEach((item) => {
                const artists = item.songArtist;
                if (!groupSong[artists])
                    groupSong[artists] = [];

                groupSong[artists].push(item);
            });
            return Object.keys(groupSong)
                .sort()
                .reduce<SongListType>((orderedBase, key) => {
                    orderedBase[key] = groupSong[key];
                    return orderedBase;
                }, {});
        }
        return base;
    }, [songsBase, configs.filter]);

    useEffect(() => {
        if (!idPlaylistParam || isNaN(Number(idPlaylistParam)))
            return setConfigs((prev) => ({ ...prev, status: "OUT" }));

        getPlaylist();
        setConfigs((prev) => ({ ...prev, status: "LOADING" }));
    }, [idPlaylistParam, forcedUpdate]);

    const offlineDB = (error: any) => {
        console.error("Error fetching playlist:", error);
        setConfigs((prev) => ({ ...prev, status: "FAILED" }));
    }

    const getPlaylist = () => {
        if (!idPlaylistParam || isNaN(Number(idPlaylistParam)))
            return setConfigs((prev) => ({ ...prev, status: "OUT" }));
        apis.dexieDB.getPlaylist(Number(idPlaylistParam))
            .then((playlist) => {
                if (!playlist)
                    return setConfigs((prev) => ({ ...prev, status: "OUT" }));
                apis.dexieDB.getSongsByIds(playlist.songsCollections)
                    .then((songs) => {
                        if (!songs)
                            return setConfigs((prev) => ({ ...prev, status: "OUT" }));
                        setSongsBase(songs);
                        setPlaylist(playlist);
                        setConfigs((prev) => ({ ...prev, status: "OK" }));
                    })
                    .catch(offlineDB);
            })
            .catch(offlineDB);
    };

    const onChangeAllSongs = () => setConfigs((prev) => ({ ...prev, filter: "ALL" }));
    const onChangeSongName = () => setConfigs((prev) => ({ ...prev, filter: "SONG" }));
    const onChangeAnime = () => setConfigs((prev) => ({ ...prev, filter: "ANIME" }));
    const onChangeArtist = () => setConfigs((prev) => ({ ...prev, filter: "ARTIST" }));

    const navigateTo = (song: JsonSong) => {
        if (configs.filter === "ANIME")
            navigate(`/anime/${song.annId}`);
        if (configs.filter === "ARTIST")
            navigate(`/artist/${song.artists[0].id}`);
    };

    const playAll = () => {
        apis.mediaDispatchEvent.playCollectionNow(Object.values(songsBase).reduce((acc, song) => { acc.push(song.annSongId); return acc; }, [] as number[]));
        apis.dexieDB.updateListenedPlaylist(playlist?.id || 0);
    };

    return (<>
        <div className='d-flex flex-row flex-wrap justify-content-center gap-0'>
            <div className='d-flex flex-column gap-0 sticky-top bg-dark border-bottom mb-2 w-100' style={{ zIndex: 1035, top: "43px" }}>
                <div className='d-flex flex-md-row column-gap-3 row-gap-0 flex-column align-items-start justify-content-start mb-2'>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-outline-light px-2 card-click' onClick={() => navigate(-1)}>
                            <i className="bi bi-chevron-left" />
                        </button>
                        <button className="btn btn-sm btn-light card-click" onClick={playAll}>
                            <i className="bi bi-play me-1" />
                            Play
                        </button>
                        <button className="btn btn-sm btn-outline-light card-click">
                            <i className="bi bi-filetype-xml me-1" /> Backup
                        </button>
                    </div>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-secondary btn-min-100 d-none d-md-block' disabled>Order</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ALL" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAllSongs} >All</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "SONG" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeSongName}>Song Name</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ANIME" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAnime}>Anime Name</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ARTIST" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeArtist}>Artist Name</button>
                    </div>
                </div>
                {window.configs.disableTitles === false &&
                    <h3 className='mb-2'>{playlist?.title || "Unknown Playlist Name"}</h3>
                }
            </div>
            <div className='col-12 mb-2' style={{ maxWidth: "460px" }}>
                <div className="w-100 d-flex justify-content-center align-items-center position-relative" style={{ maxHeight: "450px", overflow: "hidden" }}>
                    <img className='rounded-3' src={playlist?.thumbnail} style={{ maxHeight: "450px", width: "auto", maxWidth: "100%" }} alt={playlist?.title} />
                    <div className="position-absolute bottom-0 end-0 d-flex column-gap-2 px-2 py-1 text-white rounded-top rounded-end-0 bg-body" style={{ fontSize: "0.875em" }}>
                        <div>
                            <button className='btn btn-sm border-0 card-click p-0 me-2'>
                                <i className="bi bi-pencil" />
                            </button>
                        </div>
                        <span>
                            {playlist?.songsCollections.length || 0}
                            <i className="bi bi-music-note-beamed ms-1" />
                        </span>
                        <span>
                            {playlist?.listenedCount || 0}
                            <i className="bi bi-eye ms-1" />
                        </span>
                    </div>
                </div>
            </div>
            <div className="col ps-0 ps-lg-2 banner-songs-playlist">
                {configs.status === "LOADING" &&
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="spinner-border text-light" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                }
                {configs.status === "FAILED" &&
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="alert alert-danger" role="alert">
                            <h4 className="alert-heading">Error</h4>
                            <p>It seems that there was an error fetching the playlists. Please try again later.</p>
                            <button className="btn btn-sm btn-outline-light card-click" onClick={() => setForcedUpdate(prev => prev + 1)}>Try again</button>
                        </div>
                    </div>
                }
                {configs.status === "OUT" &&
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="alert alert-info" role="alert">
                            <h4 className="alert-heading">Info</h4>
                            <p>The requested playlist is not available.</p>
                            <button className="btn btn-sm btn-outline-light card-click" onClick={() => navigate("/playlist")}>Go to playlists</button>
                        </div>
                    </div>
                }
                {configs.status === "OK" && <>
                    {songsBase.length === 0 &&
                        <div className="alert alert-info" role="alert">
                            <h4 className="alert-heading">No songs found</h4>
                            <p>The requested playlist is empty.</p>
                        </div>
                    }
                    {Object.entries(songs).map(([key, value]) =>
                        <div key={key} className="col-12 mb-3">
                            {(configs.filter !== "ALL" && value.length > 0) &&
                                <h5 className='mb-2 ps-1' style={{ cursor: "pointer" }} onClick={() => navigateTo(value[0])}>{key}</h5>
                            }
                            <SongCardList songList={value} mediaDispatchEvent={apis.mediaDispatchEvent} />
                        </div>
                    )}
                </>}
            </div>
        </div>
    </>);
}

export default PlaylistEditIndex;
