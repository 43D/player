import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { JsonSong } from '../../services/infra/AniSong/iAniSongApi';
import type { ApisProps } from '../../App';
import SongCardList from '../card/SongCardList';

type Props = {
    apis: ApisProps;
};

type ConfigsType = {
    filter: "ALL" | "SONG" | "ANIME" | "ARTIST";
    filterArtist: "ALL" | "ARTIST" | "COMPOSER" | "ARRANGER";
    status: "LOADING" | "OFFLINE" | "OK";
};

type SongListType = {
    [key: string]: JsonSong[];
};

const ArtistIndex = ({ apis }: Props) => {
    const navigate = useNavigate();
    const { idArtist: idArtistParam } = useParams<string>();
    const [name, setName] = useState<string>("");
    const [forcedUpdate, setForcedUpdate] = useState<number>(0);
    const [songsBase, setSongsBase] = useState<JsonSong[]>([]);
    const [configs, setConfigs] = useState<ConfigsType>({
        filter: "ALL",
        filterArtist: "ALL",
        status: "LOADING"
    });

    const idArtist = useMemo(() => Number(idArtistParam || "0"), [idArtistParam]);

    const getByFilter = (songsBase: JsonSong[]) => {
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
        };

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
    };

    const getByFilterArtist = (songsBase: SongListType) => {
        if (configs.filterArtist === "ALL")
            return songsBase;

        Object.entries(songsBase).forEach(([key, value]) => {
            const filteredSongs = value.filter((song) => {
                if (configs.filterArtist === "ARTIST")
                    return song.artists.some((artist) => artist.id === idArtist);
                if (configs.filterArtist === "COMPOSER")
                    return song.composers.some((composer) => composer.id === idArtist);
                if (configs.filterArtist === "ARRANGER")
                    return song.arrangers.some((arranger) => arranger.id === idArtist);
                return true;
            });
            songsBase[key] = filteredSongs;
        });
        return songsBase;
    };

    const songs: SongListType = useMemo(() => {
        let base: SongListType = {
            "ALL": songsBase
        }

        if (songsBase.length === 0)
            return base;

        if (configs.filter === "ALL" && configs.filterArtist === "ALL")
            return base;
        base = getByFilter(songsBase) || base;
        base = getByFilterArtist(base);
        return base;
    }, [songsBase, configs.filter, configs.filterArtist]);

    useEffect(() => {
        if (songsBase.length === 0)
            return;

        for (let song of songsBase) {
            let artist = song.artists.find((artist) => artist.id === idArtist);
            if (!artist)
                artist = song.composers.find((artist) => artist.id === idArtist);
            if (!artist)
                artist = song.arrangers.find((artist) => artist.id === idArtist);
            if (artist) {
                setName(artist.names.join("; "));
                break;
            }
        }
    }, [songsBase]);

    useEffect(() => {
        setConfigs((prev) => ({ ...prev, status: "LOADING" }));
        searchAllSong();
    }, [idArtist, forcedUpdate]);

    const searchAllSong = () => apis.aniSongApi.fetchArtistComposerById(idArtist)
        .then(result => {
            setSongsBase(result);
            apis.dexieDB.putSongs(result);
            setConfigs((prev) => ({ ...prev, status: "OK" }));
        }).catch(error => {
            console.error(error);
            setConfigs((prev) => ({ ...prev, status: "OFFLINE" }));
        });

    const onChangeAllSongs = () => setConfigs((prev) => ({ ...prev, filter: "ALL" }));
    const onChangeSongName = () => setConfigs((prev) => ({ ...prev, filter: "SONG" }));
    const onChangeAnime = () => setConfigs((prev) => ({ ...prev, filter: "ANIME" }));
    const onChangeArtist = () => setConfigs((prev) => ({ ...prev, filter: "ARTIST" }));

    const onChangeAllArtist = () => setConfigs((prev) => ({ ...prev, filterArtist: "ALL" }));
    const onChangeArtistName = () => setConfigs((prev) => ({ ...prev, filterArtist: "ARTIST" }));
    const onChangeComposer = () => setConfigs((prev) => ({ ...prev, filterArtist: "COMPOSER" }));
    const onChangeArranger = () => setConfigs((prev) => ({ ...prev, filterArtist: "ARRANGER" }));


    const shareThisPage = () => {
        if (navigator.share) {
            navigator.share({
                title: 'Anime Song Player: ' + name,
                text: 'Artist: ' + name,
                url: window.location.href,
            })
                .then(() => console.log('Conteúdo compartilhado!'))
                .catch((erro) => console.log('Erro ao compartilhar', erro));
        }
    };

    const navigateTo = (song: JsonSong) => {
        if (configs.filter === "ANIME")
            navigate(`/anime/${song.annId}`);
        if (configs.filter === "ARTIST")
            navigate(`/artist/${song.artists[0].id}`);
    };

    const playAll = () => apis.mediaDispatchEvent.playCollectionNow(Object.values(songsBase).reduce((acc, song) => { acc.push(song.annSongId); return acc; }, [] as number[]));

    return (<>
        <div className='d-flex flex-column gap-0'>
            <div className='d-flex flex-column gap-0 sticky-top bg-dark border-bottom mb-2' style={{ zIndex: 1035, top: "43px" }}>
                <div className='d-flex flex-md-row column-gap-3 row-gap-0 flex-column align-items-start justify-content-start mb-2'>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm card-click btn-outline-light px-2' onClick={() => navigate(-1)}>
                            <i className="bi bi-chevron-left" />
                        </button>
                        <button className="btn btn-sm card-click btn-light" onClick={playAll} >
                            <i className="bi bi-play me-1" />Play All
                        </button>
                        <button className="btn btn-sm card-click btn-outline-light" onClick={shareThisPage}>
                            <i className="bi bi-share-fill me-1" /> Share
                        </button>
                    </div>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-secondary btn-min-100 d-none d-md-block' disabled>Order</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ALL" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAllSongs} >All</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "SONG" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeSongName}>Song Name</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ANIME" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAnime}>Anime Name</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ARTIST" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeArtist}>Artist Name</button>
                    </div>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-secondary btn-min-100 d-none d-md-block' disabled>Filter</button>
                        <button className={`btn card-click btn-sm ${configs.filterArtist === "ALL" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAllArtist} >All</button>
                        <button className={`btn card-click btn-sm ${configs.filterArtist === "ARTIST" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeArtistName}>Artist</button>
                        <button className={`btn card-click btn-sm ${configs.filterArtist === "COMPOSER" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeComposer}>Composer</button>
                        <button className={`btn card-click btn-sm ${configs.filterArtist === "ARRANGER" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeArranger}>Arranger</button>
                    </div>
                </div>
                {window.configs.disableTitles === false &&
                    <h3 className='mb-2'>{name}</h3>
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
                {configs.status === "OFFLINE" &&
                    <div className="d-flex justify-content-center align-items-center">
                        <div className="alert alert-danger" role="alert">
                            <h4 className="alert-heading">Offline</h4>
                            <p>It seems that the server is currently offline. Please try again later.</p>
                            <button className="btn card-click btn-sm btn-outline-light" onClick={() => setForcedUpdate(prev => prev + 1)}>Try again</button>
                        </div>
                    </div>
                }
                {configs.status === "OK" && <>
                    {Object.entries(songs).map(([key, value]) => (
                        <div key={key} className="col-12 mb-3">
                            {(configs.filter !== "ALL" && value.length > 0) &&
                                <h5 className='mb-2 ps-1 card-click' style={{ cursor: "pointer" }} onClick={() => navigateTo(value[0])}>{key}</h5>
                            }
                            <SongCardList songList={value} mediaDispatchEvent={apis.mediaDispatchEvent} />
                        </div>
                    ))}
                </>}
            </div>
        </div>
    </>);
}

export default ArtistIndex;
