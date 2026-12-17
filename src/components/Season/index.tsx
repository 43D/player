import { useEffect, useMemo, useState } from "react";
import type { JsonSong, SeasonType } from "../../services/infra/AniSong/iAniSongApi";
import type { ApisProps } from "../../App";
import { useNavigate, useParams } from "react-router-dom";
import { useDebounce } from "use-debounce";
import SongCardList from "../card/SongCardList";

type Props = {
    apis: ApisProps;
}

type ConfigsType = {
    filter: "ALL" | "SONG" | "ANIME" | "ARTIST";
    timeLeft: number;
    status: "LOADING" | "OFFLINE" | "OK";
};

type SongListType = {
    [key: string]: JsonSong[];
};

const getCurrentSeason = (data: string | undefined): SeasonType => {
    if (data && ["Winter", "Spring", "Summer", "Fall"].includes(data))
        return data as SeasonType;
    const month = new Date().getMonth() + 1; // getMonth() returns 0-11
    if (month >= 1 && month <= 3) return "Winter";
    if (month >= 4 && month <= 6) return "Spring";
    if (month >= 7 && month <= 9) return "Summer";
    return "Fall";
};

const getCurrentYear = (): number => {
    return new Date().getFullYear();
};

const SeasonIndex = ({ apis }: Props) => {
    const navigate = useNavigate();
    const { year: yearParam, season: seasonParam } = useParams<string>();
    const [songsBase, setSongsBase] = useState<JsonSong[]>([]);
    const [season, setSeason] = useState<SeasonType>(getCurrentSeason(seasonParam));
    const [year, setYear] = useState<number>(Number(yearParam) || getCurrentYear());
    const yearDebounced = useDebounce(year, 500);
    const [forcedUpdate, setForcedUpdate] = useState<number>(0);
    const [configs, setConfigs] = useState<ConfigsType>({
        filter: "ANIME",
        timeLeft: 0,
        status: "LOADING"
    });

    const title = useMemo(() => (yearDebounced[0] < 1900 || yearDebounced[0] > 2100) ? "Invalid year" : `${season} ${yearDebounced[0]}`, [season, yearDebounced]);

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
        checkRanked();
        setConfigs((prev) => ({ ...prev, status: "LOADING" }));
        if (title === "Invalid year")
            return;
        getSongs();
    }, [title, forcedUpdate]);

    const getSongs = () => apis.aniSongApi.fetchSeasonSongs(season, yearDebounced[0])
        .then((result) => {
            setSongsBase(result);
            apis.dexieDB.putSongs(result);
            setConfigs((prev) => ({ ...prev, status: "OK" }));
        })
        .catch((error: any) => {
            console.error(error);
            setConfigs((prev) => ({ ...prev, status: "OFFLINE" }));
        });

    const onChangeAllSongs = () => setConfigs((prev) => ({ ...prev, filter: "ALL" }));
    const onChangeSongName = () => setConfigs((prev) => ({ ...prev, filter: "SONG" }));
    const onChangeAnime = () => setConfigs((prev) => ({ ...prev, filter: "ANIME" }));
    const onChangeArtist = () => setConfigs((prev) => ({ ...prev, filter: "ARTIST" }));

    const handleSeasonChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedSeason = event.target.value as SeasonType;
        setSeason(selectedSeason);
    };

    const handleYearChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedYear = parseInt(event.target.value);
        if (isNaN(selectedYear) || selectedYear < 0 || selectedYear > 2100)
            return; // Ignore invalid year inputs
        setYear(isNaN(selectedYear) ? 0 : selectedYear);
    };


    const alertRankedTime = () => {
        const intervalId = setInterval(() => {
            const timeLeft = checkTimeRanked();
            setConfigs((prev) => ({ ...prev, timeLeft }));
            if (timeLeft <= 0)
                clearInterval(intervalId);
        }, 5000);
    };

    const checkTimeRanked = () => {
        const now = new Date();
        const start = 20 * 60 + 30; // 20:30 convertido em minutos
        const end = 21 * 60 + 23; // 21:23 convertido em minutos
        const fuso = ["Asia/Tokyo", "America/Chicago", "Europe/Paris"];

        for (let i = 0; i < fuso.length; i++) {
            const now_fuso = new Date(now.toLocaleString("en-US", { timeZone: fuso[i] }));
            const hours = now_fuso.getHours();
            const minutes = now_fuso.getMinutes();
            const now_minutes = hours * 60 + minutes;

            if (now_minutes >= start && now_minutes <= end)
                return end - now_minutes;
        }
        return 0;
    };

    const checkRanked = () => {
        if (checkTimeRanked() > 0)
            alertRankedTime();
    };

    const navigateTo = (song: JsonSong) => {
        if (configs.filter === "ANIME")
            navigate(`/anime/${song.annId}`);
        if (configs.filter === "ARTIST")
            navigate(`/artist/${song.artists[0].id}`);
    };

    const shareThisPage = () => {
        if (navigator.share) {
            navigator.share({
                title: 'Anime Song Player: ' + title,
                text: 'Season: ' + title,
                url: window.location.href,
            })
                .then(() => console.log('Conteúdo compartilhado!'))
                .catch((erro) => console.log('Erro ao compartilhar', erro));
        }
    };


    return (
        <div className='d-flex flex-column gap-0'>
            <div className='d-flex flex-column gap-0 sticky-top bg-dark border-bottom mb-2' style={{ zIndex: 1035, top: "43px" }}>
                {configs.timeLeft > 0 &&
                    <div className='co-12 mt-2 ps-4 bg-warning text-dark mb-0 rounded-2 border-bottom border-dark'>
                        <h1>Ranked AMQ Alert</h1>
                        <h5>Time left: {configs.timeLeft} minutes</h5>
                        <p>During ranked AMQ matches, some search functions are limited, such as searching by artist or song name.</p>
                    </div>
                }
                <div className='d-flex flex-md-row column-gap-3 row-gap-0 flex-column align-items-start justify-content-start mb-2'>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn btn-sm btn-outline-light px-2 card-click' onClick={() => navigate(-1)}>
                            <i className="bi bi-chevron-left" />
                        </button>
                        <button className="btn btn-sm btn-outline-light card-click" onClick={shareThisPage}>
                            <i className="bi bi-share-fill me-1" /> Share
                        </button>
                    </div>
                    <div className="mt-2 d-flex gap-1 flex-wrap">
                        <button className='btn card-click btn-sm btn-secondary btn-min-100 d-none d-md-block' disabled>Order</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ALL" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAllSongs} >All</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "SONG" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeSongName}>Song Name</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ANIME" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeAnime}>Anime Name</button>
                        <button className={`btn card-click btn-sm ${configs.filter === "ARTIST" ? "btn-light" : "btn-outline-light border-secondary-subtle"}`} onClick={onChangeArtist}>Artist Name</button>
                    </div>
                    <div className="mt-2 d-flex gap-1 align-items-center flex-row flex-wrap">
                        <button className='btn btn-sm btn-secondary btn-min-100 d-none d-md-block' disabled>Filters</button>
                        <div className="d-flex  input-group-sm">
                            <label className="input-group-text" htmlFor="inputSeason">Season</label>
                        </div>
                        <div className="d-flex  input-group-sm">
                            <select className="form-select pe-0" id="inputSeason" value={season} style={{ maxWidth: "93px", minWidth: "93px" }} onChange={handleSeasonChange}>
                                <option value="Winter">Winter</option>
                                <option value="Spring">Spring</option>
                                <option value="Summer">Summer</option>
                                <option value="Fall">Fall</option>
                            </select>
                        </div>
                        <div className="d-flex  input-group-sm">
                            <label className="input-group-text" htmlFor="inputYear">Year</label>
                        </div>
                        <div className="d-flex input-group-sm">
                            <input type="number" min="1900" max="2100" className="form-control" style={{ maxWidth: "65px", minWidth: "65px" }} id="inputYear" value={year} onChange={handleYearChange} />
                        </div>
                    </div>
                </div>
                {window.configs.disableTitles === false &&
                    <h4 className="mb-2">{title}</h4>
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
                            <button className="btn btn-sm btn-outline-light card-click" onClick={() => setForcedUpdate(prev => prev + 1)}>Try again</button>
                        </div>
                    </div>
                }
                {configs.status === "OK" && <>
                    {Object.entries(songs).map(([key, value]) => (
                        <div key={key} className="col-12 mb-3">
                            {(configs.filter !== "ALL" && value.length > 0) &&
                                <h5 className='mb-2 ps-1 card-click' onClick={() => navigateTo(value[0])}>{key}</h5>
                            }
                            <SongCardList songList={value} mediaDispatchEvent={apis.mediaDispatchEvent} />
                        </div>
                    ))}
                </>}
            </div>
        </div>
    )
}

export default SeasonIndex;