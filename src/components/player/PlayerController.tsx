import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { iMediaDispatchEvent } from "../../services/events/MediaDispatchEvent";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import { useNavigate } from "react-router-dom";

type Props = {
    mediaDispatchEvent: iMediaDispatchEvent;
};

export const secondToTimer = (seconds: string | number) => {
    const validSeconds = isNaN(Number(seconds)) ? 0 : Number(seconds);
    const data = new Date(0);
    data.setSeconds(validSeconds);
    return data.toISOString().substr(14, 5);
};

const PlayerController = ({ mediaDispatchEvent }: Props) => {
    const navigate = useNavigate();
    const bottomMenuRef = useRef<HTMLDivElement>(null);
    const [bottomMenuHeight, setBottomMenuHeight] = useState<number>(0);
    const [hiddenVoid, setHiddenVoid] = useState<boolean>(false);
    const [quality, setQuality] = useState<string>(window.configs.stremingQuality || "AQ");
    const [server, setServer] = useState<string>(window.configs.server || "ANE");
    const [muted, setMuted] = useState<boolean>(window.configs.muted || false);
    const [paused, setPaused] = useState<boolean>(window.configs.paused || true);
    const [loop, setLoop] = useState<boolean>(window.configs.loop || false);
    const [volume, setVolume] = useState<number>(window.configs.volume || 50);
    const [timelineNow, setTimelineNow] = useState<number>(1);
    const [duration, setDuration] = useState<number>(0);
    const [songTitle, setSongTitle] = useState<string>(".");
    const [songArtist, setSongArtist] = useState<string>("");
    const [animeID, setAnimeID] = useState<number>();
    const [artistId, setArtistId] = useState<number>();
    const [secondsMode, setSecondsMode] = useState<"total" | "remaining">(window.configs.secondsMode || "total");

    useLayoutEffect(() => {
        const bottomMenu = bottomMenuRef.current;

        if (!bottomMenu) return;

        const updateHeight = () => {
            setBottomMenuHeight(bottomMenu.getBoundingClientRect().height);
        };

        updateHeight();

        const observer = new ResizeObserver(updateHeight);
        observer.observe(bottomMenu);

        return () => observer.disconnect();
    }, []);

    const hiddenVoidFlag = () => setHiddenVoid(true);
    const showVoidFlag = () => setHiddenVoid(false);

    useEffect(() => {
        window.addEventListener("showBottomVoid", showVoidFlag);
        window.addEventListener("hiddenBottomVoid", hiddenVoidFlag);
        window.addEventListener("updatePaused", updatePausedByMediaEvent);
        window.addEventListener("updateMetadados", updateMetadados);
        window.addEventListener("updateSeconds", updateSeconds);

        return () => {
            window.removeEventListener("showBottomVoid", showVoidFlag);
            window.removeEventListener("hiddenBottomVoid", hiddenVoidFlag);
            window.removeEventListener("updatePaused", updatePausedByMediaEvent);
            window.removeEventListener("updateMetadados", updateMetadados);
            window.removeEventListener("updateSeconds", updateSeconds);
        };
    }, []);

    useEffect(() => {
        window.configs.bottomMenuHeight = bottomMenuHeight;
        window.dispatchEvent(new CustomEvent("bottomMenuHeightChanged", { detail: bottomMenuHeight }));
    }, [bottomMenuHeight]);

    const updateMetadados = (event: CustomEvent<JsonSong>) => {
        const json = event.detail;
        setSongTitle(json.songName);
        setSongArtist(json.artists[0]?.names.join("; "));
        setDuration(json.songLength);
        setAnimeID(json.annId);
        setArtistId(json.artists[0]?.id);
    };

    const updateSeconds = (event: CustomEvent<number>) => setTimelineNow(event.detail);

    const updateQuality = (event: React.ChangeEvent<HTMLInputElement>) => {
        const newQuality = event.target.value as "HQ" | "MQ" | "AQ";
        setQuality(newQuality);
        window.configs.stremingQuality = newQuality;
        localStorage.setItem("configs", JSON.stringify(window.configs));
        if (newQuality === "AQ")
            mediaDispatchEvent.hiddenVideoModal();
    };

    const updateServer = (event: React.ChangeEvent<HTMLInputElement>) => {
        const newServer = event.target.value as "ANW" | "ANE" | "EU1";
        setServer(newServer);
        window.configs.server = newServer;
        localStorage.setItem("configs", JSON.stringify(window.configs));
    };

    const updateMuted = () => setMuted(prev => {
        window.configs.muted = !prev;
        localStorage.setItem("configs", JSON.stringify(window.configs));
        mediaDispatchEvent.updateVolume();
        return window.configs.muted;
    });

    const updatePausedByMediaEvent = () => {
        setPaused(window.configs.paused);
        localStorage.setItem("configs", JSON.stringify(window.configs));
    };

    const updateVolume = (event: React.ChangeEvent<HTMLInputElement>) => {
        let value = parseInt(event.target.value, 10);
        if (value < 0) value = 0;
        if (value > 100) value = 100;

        window.configs.volume = value;
        setVolume(value);
        if (window.configs.muted && value > 0) {
            window.configs.muted = false;
            setMuted(false);
        }
        localStorage.setItem("configs", JSON.stringify(window.configs));
        mediaDispatchEvent.updateVolume();
    };

    const updateLoop = () => setLoop(prev => {
        const newLoop = !prev;
        window.configs.loop = newLoop;
        localStorage.setItem("configs", JSON.stringify(window.configs));
        return newLoop;
    });

    const openAnn = () => {
        if (animeID)
            navigate(`/anime/${animeID}`);
    };
    const openArtist = () => {
        if (artistId)
            navigate(`/artist/${artistId}`);
    };

    const handleTimelineChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const newTimelineNow = (parseInt(event.target.value, 10) / 120000) * duration;
        mediaDispatchEvent.updateMediaSeconds(newTimelineNow);
    };

    const toggleSecondsMode = () => setSecondsMode(prev => {
        const newMode = prev === "total" ? "remaining" : "total";
        window.configs.secondsMode = newMode;
        localStorage.setItem("configs", JSON.stringify(window.configs));
        return newMode;
    });

    return (<>
        <div id="void-blank" className={hiddenVoid ? "d-none" : ""} style={{ height: `${bottomMenuHeight}px` }} />
        <div id="bottom-menu" ref={bottomMenuRef} className="fixed-bottom border-top text-light bg-body">
            <div className="d-flex flex-column flex-md-row justify-content-center justify-content-md-between align-items-center pb-0 pt-1">
                <div className="d-flex flex-grow-1 w-100-mobile justify-content-center align-items-center">
                    <div className="ui-seekbar px-3 d-flex w-100 justify-content-center flex-column">
                        <div className="d-flex justify-content-between column-gap-2 align-items-center">
                            <p className="mb-0" id="time">{secondToTimer(timelineNow)}</p>
                            <input type="range" id="timeline-now" onChange={handleTimelineChange} value={120000 / duration * timelineNow} className="flex-grow-1 mb-0" min="0" max="120000" />
                            <p className="mb-0 card-click" id="duration" onClick={toggleSecondsMode}>{secondsMode === "remaining" && "-"}{secondToTimer(secondsMode === "total" ? duration : duration - timelineNow)}</p>
                        </div>
                        <div className="d-flex titule-bar-name text-center flex-column flex-sm-row gap-0 justify-content-center justify-content-md-start align-items-start align-items-md-end">
                            <p className="mb-0 me-2 p-0 tex-body song-title-overflow text-start card-click" onClick={openAnn} >{songTitle}</p>
                            <p className="mb-0 p-0 text-secondary song-title-overflow text-start card-click" onClick={openArtist} style={{ fontSize: '0.875rem' }}>{songArtist}</p>
                        </div>
                    </div>
                </div>
                <div className="d-flex justify-content-center align-items-center mb-1">
                    <div className="d-flex justify-content-center flex-wrap gap-1 mx-2">
                        <button type="button" className="btn btn-outline-dark text-light dropdown-toggle border rounded-pill card-click"
                            data-bs-toggle="dropdown" aria-expanded="false" id="btn-volume" data-bs-auto-close="outside">
                            <i className="bi bi-volume-up" />
                        </button>
                        <div className="dropdown-menu dropdown-menu-end" id="menu-volume">
                            <div className="d-flex align-items-center">
                                <button id="volume-mute" type="button" className={`btn ${muted ? 'btn-danger' : 'btn-dark'} text-light border rounded-circle mx-2 card-click`} onClick={updateMuted}>
                                    <span id="play">
                                        <i className="bi bi-volume-mute" />
                                    </span>
                                </button>
                                <input type="range" min="0" max="100" value={volume} onChange={updateVolume} className="ui-slider mx-2 " id="volume" />
                            </div>
                        </div>
                        <button type="button" id="btn-preview" className="btn btn-outline-dark text-light border rounded-circle card-click" onClick={mediaDispatchEvent.prevQueue}>
                            <i className="bi bi-arrow-left" />
                        </button>
                        <button type="button" id="btn-play" className="btn btn-outline-dark text-light border rounded-pill card-click" onClick={mediaDispatchEvent.togglePlayPause}>
                            <i className={`bi ${paused ? 'bi-play' : 'bi-pause'}`} />
                        </button>
                        <button type="button" id="btn-next" className="btn btn-outline-dark text-light border rounded-circle card-click" onClick={mediaDispatchEvent.nextQueue}>
                            <i className="bi bi-arrow-right" />
                        </button>
                        <button type="button" className="btn btn-outline-dark text-light dropdown-toggle border rounded-pill card-click"
                            data-bs-toggle="dropdown" aria-expanded="false" id="btn-more" data-bs-auto-close="outside" >
                            <i className="bi bi-three-dots" />
                        </button>
                        <ul className="dropdown-menu dropdown-menu-start" id="menu-more" style={{ minWidth: "200px" }}>
                            <li>
                                <button type="button" id="btn-random" className="w-100 btn btn-outline-light border-0 px-2 text-start card-click" onClick={mediaDispatchEvent.shufleQueue}>
                                    <i className="bi bi-shuffle" /> Shuffle queue
                                </button>
                            </li>
                            <li>
                                <input className="btn-check" type="checkbox" onChange={updateLoop} checked={loop} name="radio-loop-queue-option-name" id="radio-loop-queue-option" />
                                <label className="btn btn-outline-light border-0 w-100 text-start card-click px-2" htmlFor="radio-loop-queue-option">
                                    <i className="bi bi-arrow-clockwise" /> Loop queue
                                </label>
                            </li>
                            <li>
                                <button type="button" id="btn-link" className="w-100 btn btn-outline-light border-0 px-2 text-start card-click" onClick={mediaDispatchEvent.getLinkAction}>
                                    <i className="bi bi-link-45deg" /> Get link
                                </button>
                            </li>
                            <li>
                                <button type="button" id="btn-quality-media-menu" className="w-100 btn btn-outline-light border-0 dropdown-toggle px-2 text-start card-click"
                                    data-bs-toggle="collapse" aria-expanded="false" data-bs-target="#menu-quality-media" aria-controls="menu-quality-media">
                                    <i className="bi bi-badge-hd" /> Streaming quality
                                </button>
                            </li>
                            <li className="collapse px-4 mb-3 mt-1" id="menu-quality-media">
                                <div className=" d-flex flex-column">
                                    <input className="btn-check" checked={quality === "AQ"} onChange={updateQuality} value="AQ" type="radio" name="radio-streming-quality-option" id="radio-streming-quality-option1" />
                                    <label className="btn btn-outline-light w-100 text-start  card-click" htmlFor="radio-streming-quality-option1">
                                        <i className="bi bi-music-note" /> Audio only
                                    </label>
                                    <input className="btn-check" checked={quality === "MQ"} onChange={updateQuality} value="MQ" type="radio" name="radio-streming-quality-option" id="radio-streming-quality-option2" />
                                    <label className="btn btn-outline-light w-100 text-start  card-click" htmlFor="radio-streming-quality-option2">
                                        <i className="bi bi-badge-sd" /> 480p
                                    </label>
                                    <input className="btn-check" checked={quality === "HQ"} onChange={updateQuality} value="HQ" type="radio" name="radio-streming-quality-option" id="radio-streming-quality-option3" />
                                    <label className="btn btn-outline-light w-100 text-start  card-click" htmlFor="radio-streming-quality-option3">
                                        <i className="bi bi-badge-hd" /> 720p
                                    </label>
                                </div>
                                <div>
                                    <p className="mb-0 mt-2 text-center"> <i className="bi bi-info"></i> Change effective <br />
                                        from the next song</p>
                                </div>
                            </li>
                            <li>
                                <button type="button" id="btn-server" className="w-100 btn btn-outline-light border-0 dropdown-toggle px-2 text-start"
                                    data-bs-toggle="collapse" aria-expanded="false" data-bs-target="#menu-server" aria-controls="menu-server">
                                    <i className="bi bi-hdd-network" /> Host server
                                </button>
                            </li>
                            <li className="collapse px-4 mb-1 mt-1" id="menu-server">
                                <div className=" d-flex flex-column">
                                    <input className="btn-check" checked={server === "EU1"} onChange={updateServer} type="radio" name="radio-server-option" id="radio-server-option1" value="EU1" />
                                    <label className="btn btn-outline-light w-100 text-start  card-click" htmlFor="radio-server-option1">
                                        Europe
                                    </label>
                                    <input className="btn-check" checked={server === "ANW"} onChange={updateServer} type="radio" name="radio-server-option" id="radio-server-option2" value="ANW" />
                                    <label className="btn btn-outline-light w-100 text-start  card-click" htmlFor="radio-server-option2">
                                        American West
                                    </label>
                                    <input className="btn-check" checked={server === "ANE"} onChange={updateServer} type="radio" name="radio-server-option" id="radio-server-option3" value="ANE" />
                                    <label className="btn btn-outline-light w-100 text-start  card-click" htmlFor="radio-server-option3">
                                        American East
                                    </label>
                                </div>
                                <div>
                                    <p className="mb-0 mt-2 text-center">
                                        <i className="bi bi-info" /> Change effective <br />
                                        from the next song</p>
                                </div>
                            </li>
                        </ul>
                        <div className="d-flex justify-content-center gap-1 m-0">
                            <button className="btn btn-outline-dark text-light border rounded-circle card-click" onClick={mediaDispatchEvent.toggleShowVideo} disabled={quality === "AQ"}>
                                <i className="bi bi-film" />
                            </button>
                            <button id="btn-list-collapse" className="btn btn-outline-dark rounded-pill text-light card-click" onClick={mediaDispatchEvent.toggleShowQueue} style={{ minWidth: "100px" }}>
                                Queue
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div >
    </>)
}

export default PlayerController