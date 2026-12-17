import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { JsonSong, LinkesTypes } from '../../services/infra/AniSong/iAniSongApi';
import type { ApisProps } from '../../App';
import SongCardList from '../card/SongCardList';
import type { AnimeAnnDataType, AnimeAnnRelatedType, RelatedType } from '../../services/infra/Ann/iAnnApi';
import AnimeInformation from './AnimeInformation';
import type { JikanAnimeDataType } from '../../services/infra/Jikan/iJikanApi';

type Props = {
    apis: ApisProps;
};

type ConfigsType = {
    filter: "ALL" | "SONG" | "TYPE" | "ARTIST";
    tab: "SONG" | "INFO";
    status: "LOADING" | "OFFLINE" | "OK";
};

type SongListType = {
    [key: string]: JsonSong[];
};

const AnimeIndex = ({ apis }: Props) => {
    const navigate = useNavigate();
    const { idAnime: idAnimeParam } = useParams<string>();
    const [name, setName] = useState<string>("");
    const [linksIds, setLinksIds] = useState<LinkesTypes>({
        anidb: null,
        anilist: null,
        kitsu: null,
        myanimelist: null
    });
    const [forcedUpdate, setForcedUpdate] = useState<number>(0);
    const [annData, setAnnData] = useState<AnimeAnnDataType>();
    const [jikanData, setJikanData] = useState<JikanAnimeDataType>();
    const [annRelated, setAnnRelated] = useState<AnimeAnnRelatedType>();
    const [songsBase, setSongsBase] = useState<JsonSong[]>([]);
    const [configs, setConfigs] = useState<ConfigsType>({
        filter: "TYPE",
        tab: "SONG",
        status: "LOADING"
    });

    const idAnime = useMemo(() => Number(idAnimeParam || "0"), [idAnimeParam]);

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
        }

        if (configs.filter === "TYPE") {
            const groups: SongListType = songsBase.reduce((acc: { [x: string]: any[]; }, obj: JsonSong) => {
                const key = obj.songType.split(" ")[0];
                if (!acc[key]) {
                    acc[key] = [];
                }
                acc[key].push(obj);
                return acc;
            }, {});

            return Object.entries(groups)
                .sort(([, a], [, b]) => a[0].animeENName.localeCompare(b[0].animeENName))
                .reduce<SongListType>((orderedBase, [key, value]) => {
                    orderedBase[key] = value;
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

    const songs: SongListType = useMemo(() => {
        let base: SongListType = {
            "ALL": songsBase
        }

        if (songsBase.length === 0 || configs.filter === "ALL")
            return base;

        return getByFilter(songsBase) || base;
    }, [songsBase, configs.filter]);

    useEffect(() => {
        if (songsBase.length === 0)
            return;
        setName(songsBase[0].animeJPName);
        setLinksIds(songsBase[0].linked_ids);
    }, [songsBase]);

    useEffect(() => {
        setConfigs((prev) => ({ ...prev, status: "LOADING", filter: "TYPE", tab: "SONG" }));
        searchAllSong();
        searchDataAnn();
    }, [idAnime, forcedUpdate]);

    useEffect(() => {
        if (!linksIds || linksIds.myanimelist === null)
            return;
        searchDataJikan(linksIds.myanimelist);
    }, [linksIds]);

    const searchDataJikan = (mal_id: number) => apis.jikanApi.getAnimeData(mal_id)
        .then((result) => {
            setJikanData(result);
            apis.dexieDB.putThumbnail(idAnime, result.data.images.large);
        })
        .catch(error => {
            console.error(error);
        });

    const searchDataAnn = () => apis.annApi.getAnimeData(idAnime)
        .then(result => {
            setAnnData(result);
            searchRelatedAnn(result.related);
            apis.dexieDB.putThumbnail(idAnime, result.image_cover);
        }).catch(error => {
            console.error(error);
        });

    const searchRelatedAnn = (related: AnimeAnnRelatedType) => {
        const ids = [...related.next, ...related.prev].map(item => Number(item.id));
        apis.aniSongApi.fetchSongByListId(ids)
            .then(result => {
                const find = (item: RelatedType) => {
                    const song = result.find(song => song.annId === Number(item.id));
                    return {
                        ...item,
                        name: song ? song.animeENName : "NOT_FOUND"
                    };
                };
                setAnnRelated({
                    next: related.next.map(find).filter(item => item.name !== "NOT_FOUND"),
                    prev: related.prev.map(find).filter(item => item.name !== "NOT_FOUND")
                });
            }).catch(error => {
                console.error(error);
            });
    };

    const searchAllSong = () => apis.aniSongApi.fetchSongById(idAnime)
        .then(result => {
            setSongsBase(result);
            apis.dexieDB.putSongs(result);
            setConfigs((prev) => ({ ...prev, status: "OK" }));
        }).catch(error => {
            console.error(error);
            setConfigs((prev) => ({ ...prev, status: "OFFLINE" }));
        });

    const onChangeTabSongs = () => setConfigs((prev) => ({ ...prev, tab: "SONG" }));
    const onChangeTabInfo = () => setConfigs((prev) => ({ ...prev, tab: "INFO" }));
    const onChangeAllSongs = () => setConfigs((prev) => ({ ...prev, filter: "ALL" }));
    const onChangeSongName = () => setConfigs((prev) => ({ ...prev, filter: "SONG" }));
    const onChangeAnimeType = () => setConfigs((prev) => ({ ...prev, filter: "TYPE" }));
    const onChangeArtist = () => setConfigs((prev) => ({ ...prev, filter: "ARTIST" }));

    const shareThisPage = () => {
        if (navigator.share) {
            navigator.share({
                title: 'Anime Song Player: ' + name,
                text: 'Anime: ' + name,
                url: window.location.href,
            })
                .then(() => console.log('Conteúdo compartilhado!'))
                .catch((erro) => console.error('Erro ao compartilhar', erro));
        }
    };

    const navigateTo = (song: JsonSong) => {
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
                        <button className="btn btn-sm  card-click btn-light" onClick={playAll} >
                            <i className="bi bi-play me-1" />Play All
                        </button>
                        <button className="btn btn-sm btn-outline-light card-click" onClick={shareThisPage}>
                            <i className="bi bi-share-fill me-1" /> Share
                        </button>
                    </div>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-secondary btn-min-100 d-none d-md-block' disabled>Data</button>
                        <button className={`btn card-click btn-sm ${configs.tab === "SONG" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeTabSongs} >Song List</button>
                        <button className={`btn card-click btn-sm ${configs.tab === "INFO" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeTabInfo} >Information</button>
                    </div>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-secondary btn-min-100 d-none d-md-block' disabled>Order</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ALL" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAllSongs} >All</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "SONG" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeSongName}>Song Name</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "TYPE" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAnimeType}>Type</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ARTIST" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeArtist}>Artist Name</button>
                    </div>
                </div>
                {window.configs.disableTitles === false &&
                    <div className='mb-2'>
                        <h3 className=''>{name}</h3>
                        {jikanData &&
                            <h6> {jikanData.data.titleEnglish} - {jikanData.data.year} ({jikanData.data.type})</h6>
                        }
                    </div>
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
                            <button className="btn btn-sm btn-outline-light" onClick={() => setForcedUpdate(prev => prev + 1)}>Try again</button>
                        </div>
                    </div>
                }
                {(configs.status === "OK" && configs.tab === "SONG") && <>
                    {Object.entries(songs).map(([key, value]) => (
                        <div key={key} className="col-12 mb-3">
                            {(configs.filter !== "ALL" && value.length > 0) &&
                                <h5 className='mb-2 ps-1' style={{ cursor: "pointer" }} onClick={() => navigateTo(value[0])}>{key}</h5>
                            }
                            <SongCardList songList={value} mediaDispatchEvent={apis.mediaDispatchEvent} />
                        </div>
                    ))}
                </>}
                {(configs.tab === "INFO") && <>
                    <AnimeInformation annData={annData} annRelated={annRelated} jikanData={jikanData} linksIds={linksIds} />
                </>}
            </div>
        </div>
    </>);
}

export default AnimeIndex;
