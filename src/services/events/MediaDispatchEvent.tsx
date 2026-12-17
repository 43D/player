import type { JsonSong } from "../infra/AniSong/iAniSongApi";

export declare interface iMediaDispatchEvent {
    toggleShowVideo: () => void;
    toggleShowQueue: () => void;
    hiddenVideoModal: () => void;
    playSongNow: (songId: number) => void;
    addQueue: (songId: number) => void;
    addPlaylistModal: (json: JsonSong) => void;
    createPlaylistFinished: () => void;
    createPlaylistReset: () => void;
    restoreQueue: () => void;
    nextQueue: () => void;
    prevQueue: () => void;
    clearQueue: () => void;
    addAfterCurrent: (songId: number) => void;
    removeFromQueue: (songId: number) => void;
    togglePlayPause: () => void;
    shufleQueue: () => void;
    getLinkAction: () => void;
    updateVolume: () => void;
    playCollectionNow: (songIds: number[]) => void;
    updatePaused: () => void;
    updateMetadados: (json: JsonSong) => void;
    updateSeconds: (seconds: number) => void;
    updateMediaSeconds: (seconds: number) => void;
    
}

const MediaDispatchEvent = (): iMediaDispatchEvent => {
    const dispatcCustomhEvent = (event: string, detail: any = {}) => window.dispatchEvent(new CustomEvent(event, { detail: detail }));

    return {
        toggleShowVideo: () => dispatcCustomhEvent("showVideoModal"),
        toggleShowQueue: () => dispatcCustomhEvent("showQueueModal"),
        hiddenVideoModal: () => dispatcCustomhEvent("hiddenVideoModal"),
        createPlaylistFinished: () => dispatcCustomhEvent("createPlaylistFinished"),
        createPlaylistReset: () => dispatcCustomhEvent("createPlaylistReset"),
        addPlaylistModal: (json: JsonSong) => dispatcCustomhEvent("addPlaylistModal", json), // not implemented yet
        playSongNow: (songId: number) => dispatcCustomhEvent("playSongNow", songId),
        playCollectionNow: (songIds: number[]) => dispatcCustomhEvent("playCollectionNow", songIds),
        addQueue: (songId: number) => dispatcCustomhEvent("addToQueue", songId),
        restoreQueue: () => dispatcCustomhEvent("restoreQueue"),
        nextQueue: () => dispatcCustomhEvent("nextQueue"),
        prevQueue: () => dispatcCustomhEvent("prevQueue"),
        clearQueue: () => dispatcCustomhEvent("clearQueue"),
        addAfterCurrent: (songId: number) => dispatcCustomhEvent("addAfterCurrent", songId),
        removeFromQueue: (songId: number) => dispatcCustomhEvent("removeFromQueue", songId),
        togglePlayPause: () => dispatcCustomhEvent("togglePlayPause"),
        shufleQueue: () => dispatcCustomhEvent("shufleQueue"),
        getLinkAction: () => dispatcCustomhEvent("getLinkAction"),
        updateVolume: () => dispatcCustomhEvent("updateVolume"),
        updatePaused: () => dispatcCustomhEvent("updatePaused"),
        updateMetadados: (json: JsonSong) => dispatcCustomhEvent("updateMetadados", json),
        updateSeconds: (seconds: number) => dispatcCustomhEvent("updateSeconds", seconds),
        updateMediaSeconds: (seconds: number) => dispatcCustomhEvent("updateMediaSeconds", seconds),
    }
}

export default MediaDispatchEvent;