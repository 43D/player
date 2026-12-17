import { useEffect, useMemo, useRef, useState } from "react";
import UniqueNumberList from "../../services/queue/UniqueNumberList";
import type { ApisProps } from "../../App";
import { useDebounce } from "use-debounce";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";

type Props = {
    apis: ApisProps;
}

const Player = ({ apis }: Props) => {
    const [observable, setObservable] = useState<number>(0);
    const [trigger] = useDebounce(observable, 500);
    const videoRef = useRef<HTMLVideoElement>(null);
    const audioRef = useRef<HTMLAudioElement>(null);
    const queue = useMemo(() => new UniqueNumberList(), []);
    const [hostMap] = useState({
        ANW: {
            url: "https://nawdist.animemusicquiz.com/",
            url_discord: 'https://' + window.location.hostname + "/american/",
        },
        ANE: {
            url: "https://naedist.animemusicquiz.com/",
            url_discord: 'https://' + window.location.hostname + "/american2/",
        },
        EU1: {
            url: "https://eudist.animemusicquiz.com/",
            url_discord: 'https://' + window.location.hostname + "/europe/",
        },
        CATBOX: {
            url: "https://naedist.animemusicquiz.com/",
            url_discord: 'https://' + window.location.hostname + "/catbox/",
        },
    });
    const [heightControl, setHeightControl] = useState<number>(0);

    useEffect(() => {
        window.addEventListener("bottomMenuHeightChanged", changeBottomMenuHeight);
        setHeightControl(parseInt(localStorage.getItem("bottomMenuHeight") || "0"));
        return () => {
            window.removeEventListener("bottomMenuHeightChanged", changeBottomMenuHeight);
        };
    }, []);

    const changeBottomMenuHeight = (event: CustomEvent<number>) => setHeightControl(event.detail);

    const isDiscord = () => window.location.hostname.includes("discordsays.com");

    const getHost = () => {
        const server = window.configs.server || "ANW";
        if (isDiscord()) {
            return hostMap[server].url_discord;
        }
        return hostMap[server].url;
    };

    const metadado = async (json: JsonSong) => {
        apis.mediaDispatchEvent.updateMetadados(json);
        if ('mediaSession' in navigator) {
            const thumbnailDB = await apis.dexieDB.getThumbnail(json.annId);
            const thumbnail = thumbnailDB?.url || "https://43d.github.io/player/logo.png";
            const artist = (json.songArtist) ? json.songArtist.toString() : "????";
            navigator.mediaSession.metadata = new MediaMetadata({
                title: json.songName,
                artist: artist,
                album: json.animeJPName || json.animeENName || "????",
                artwork: [
                    { src: thumbnail, sizes: '512x512', type: 'image/png' },
                ],
            });
        }
    };

    const updateMediaDOM = () => {
        if (!queue.current) return;
        window.configs.lastPlayedSongId = queue.current;
        window.configs.paused = false;
        apis.mediaDispatchEvent.updatePaused();
        videoRef.current!.src = "invalid_asp";
        audioRef.current!.src = "invalid_asp";
        const host = getHost();
        const stremingQuality = window.configs.stremingQuality || "HQ";
        updateVolume();
        const srcType = window.configs.stremingQuality !== "AQ" ? "video" : "audio"
        const baseDOM = (srcType === "video") ? videoRef.current! : audioRef.current!;
        apis.dexieDB.getSong(queue.current)
            .then((songData) => {
                if (!songData) return;
                const filename = stremingQuality === "MQ" ? songData.MQ : stremingQuality === "HQ" ? songData.HQ : songData.audio;
                const sourcebase = `${host}${filename}`;
                baseDOM!.src = sourcebase;
                baseDOM!.load();
                baseDOM!.play();
                apis.dexieDB.updateListenedSong(songData.annSongId);
                metadado(songData);
            });
    };

    useEffect(updateMediaDOM, [trigger]);

    const nextChangeQueue = () => setObservable(prev => prev + 1);

    const shufleQueue = () => queue.shuffle();

    const nextQueue = () => queue.next(window.configs.loop || false);

    const prevQueue = () => queue.prev(window.configs.loop || false);

    const restoreQueue = () => {
        const lastPlayedIndex = window.queue.songsCollections.indexOf(window.configs.lastPlayedSongId || 0);
        queue.restore(window.queue.songsCollections, lastPlayedIndex > 0 ? lastPlayedIndex : 0, window.configs.autoplay || false);
    };

    const saveQueue = () => apis.dexieDB.saveQueue(queue.getList())

    const addToQueue = (event: CustomEvent<number>) => {
        queue.addToEnd(event.detail);
        saveQueue();
    };

    const addAfterCurrent = (event: CustomEvent<number>) => {
        queue.addAfterCurrent(event.detail);
        saveQueue();
    };

    const removeFromQueue = (event: CustomEvent<number>) => {
        queue.remove(event.detail);
        saveQueue();
    };

    const clearQueue = () => {
        queue.clear();
        saveQueue();
    };

    const playSongNow = (event: CustomEvent<number>) => {
        const songId = event.detail;
        if (queue.current !== songId) {
            queue.clear();
            queue.addToEnd(songId);
            saveQueue();
        } else
            updateMediaDOM();
    };

    const updatePaused = (paused: boolean) => {
        window.configs.paused = paused;
        apis.mediaDispatchEvent.updatePaused();
    };

    const togglePlayPause = () => {
        const source = (videoRef.current!.src || "invalid_asp").includes("invalid_asp") ? audioRef.current! : videoRef.current!;
        source.paused ? source.play() : source.pause();
        updatePaused(source.paused);
    };

    const getLinkAction = () => {
        const source = (videoRef.current!.src || "invalid_asp").includes("invalid_asp") ? audioRef.current! : videoRef.current!;
        navigator.clipboard.writeText(source.src);
    };

    const updateVolume = () => {
        audioRef.current!.volume = window.configs.muted ? 0 : window.configs.volume / 100;
        videoRef.current!.volume = window.configs.muted ? 0 : window.configs.volume / 100;
    };

    const playCollectionNow = (event: CustomEvent<number[]>) => {
        const songIds = event.detail;
        queue.clear();
        queue.restore(songIds, 0, window.configs.autoplay || false);
        saveQueue();
    };

    const toggleFullScreen = () => {
        if (!videoRef.current || (videoRef.current!.src || "invalid_asp").includes("invalid_asp")) return;
        videoRef.current.requestFullscreen();
    };

    const togglePIP = () => {
        if (!videoRef.current || (videoRef.current!.src || "invalid_asp").includes("invalid_asp")) return;
        videoRef.current.requestPictureInPicture();
    };

    const dispatchCurrentTime = (event: React.SyntheticEvent<HTMLMediaElement>) => {
        apis.mediaDispatchEvent.updateSeconds(event.currentTarget.currentTime);
    };

    const updateMediaSeconds = (event: CustomEvent<number>) => {
        const source = (videoRef.current!.src || "invalid_asp").includes("invalid_asp") ? audioRef.current! : videoRef.current!;
        source.currentTime = event.detail;
    };

    useEffect(() => {
        window.addEventListener("nextChangeQueue", nextChangeQueue);
        window.addEventListener("addToQueue", addToQueue);
        window.addEventListener("addAfterCurrent", addAfterCurrent);
        window.addEventListener("removeFromQueue", removeFromQueue);
        window.addEventListener("clearQueue", clearQueue);
        window.addEventListener("nextQueue", nextQueue);
        window.addEventListener("prevQueue", prevQueue);
        window.addEventListener("restoreQueue", restoreQueue);
        window.addEventListener("playSongNow", playSongNow);
        window.addEventListener("togglePlayPause", togglePlayPause);
        window.addEventListener("shufleQueue", shufleQueue);
        window.addEventListener("getLinkAction", getLinkAction);
        window.addEventListener("updateVolume", updateVolume);
        window.addEventListener("playCollectionNow", playCollectionNow);
        window.addEventListener("updateMediaSeconds", updateMediaSeconds);

        return () => {
            window.removeEventListener("nextChangeQueue", nextChangeQueue);
            window.removeEventListener("addToQueue", addToQueue);
            window.removeEventListener("addAfterCurrent", addAfterCurrent);
            window.removeEventListener("removeFromQueue", removeFromQueue);
            window.removeEventListener("clearQueue", clearQueue);
            window.removeEventListener("nextQueue", nextQueue);
            window.removeEventListener("prevQueue", prevQueue);
            window.removeEventListener("restoreQueue", restoreQueue);
            window.removeEventListener("playSongNow", playSongNow);
            window.removeEventListener("togglePlayPause", togglePlayPause);
            window.removeEventListener("shufleQueue", shufleQueue);
            window.removeEventListener("getLinkAction", getLinkAction);
            window.removeEventListener("updateVolume", updateVolume);
            window.removeEventListener("playCollectionNow", playCollectionNow);
            window.removeEventListener("updateMediaSeconds", updateMediaSeconds);
        };
    }, []);

    return (<>
        <div className="p-0 m-0" style={{ height: `calc(100vh - 46.54px - ${heightControl}px)`, width: "100vw" }}>
            <div className="h-100 d-flex justify-content-center flex-column">
                <video id="video" className="w-100" onTimeUpdate={dispatchCurrentTime} ref={videoRef} onPause={() => updatePaused(true)} onPlay={() => updatePaused(false)} onEnded={nextQueue} />
                <div className="position-absolute d-flex flex-column row-gap-2 px-1 py-1 text-white rounded-top rounded-end-0 bg-body" style={{ fontSize: "0.875em", top: "46px" }}>
                    <button className="btn py-0 px-1 border-0 card-click" onClick={toggleFullScreen} style={{ fontSize: "0.875em" }}><i className="bi bi-fullscreen" /></button>
                    <button className="btn py-0 px-1 border-0 card-click" onClick={togglePIP} style={{ fontSize: "0.875em" }}><i className="bi bi-pip" /></button>
                </div>
            </div>
            <div className="d-none">
                <audio id="audio" ref={audioRef} onTimeUpdate={dispatchCurrentTime} onPause={() => updatePaused(true)} onPlay={() => updatePaused(false)} onEnded={nextQueue} />
            </div>
        </div>
    </>);
}

export default Player;