import { storageKey } from "./database/storageErrors";
import { getMessages } from "../i18n/index.ts";
import { useSyncExternalStore } from "react";
import { db, library } from "./database/useDexieDB";
import { copyLink, notify } from "./feedback";
import type { JsonSong } from "./infra/AniSong/iAniSongApi";
import AnnApi from "./infra/Ann/AnnApi";
import { mediaSources, type MediaSource } from "./mediaSources";
import { configure, getConfig } from "./preferences";
import UniqueNumberList from "./queue/UniqueNumberList";

type Playback = {
    ids: readonly number[];
    current?: number;
    song?: JsonSong;
    source?: MediaSource;
    duration: number;
    time: number;
    paused: boolean;
    loading: boolean;
    error?: boolean;
    failedSources?: string[];
    canUndo?: boolean;
};

const empty: Playback = { ids: [], time: 0, duration: 0, paused: true, loading: false };

class Player {
    private queue = new UniqueNumberList();
    private state = empty;
    private listeners = new Set<() => void>();
    private audio?: HTMLAudioElement;
    private video?: HTMLVideoElement;
    private media?: HTMLMediaElement;
    private detachSource?: () => void;
    private version = 0;
    private failed = new Set<number>();
    private pendingPlaylist?: number;
    private wantsPlay = false;
    private undoQueue?: { ids: readonly number[]; current?: number };
    private progress?: { id: Promise<number | undefined>; seconds: number };

    snapshot = () => this.state;

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };

    private update(changes: Partial<Playback>) {
        this.state = { ...this.state, ...changes };
        this.listeners.forEach(listener => listener());
    }

    attach(audio: HTMLAudioElement, video: HTMLVideoElement) {
        this.audio = audio;
        this.video = video;
        const version = ++this.version;
        library.getQueue().then(saved => {
            if (this.version !== version || !saved?.songsCollections.length) return;
            const { lastPlayedSongId, autoplay } = getConfig();
            this.queue.restore(saved.songsCollections, lastPlayedSongId);
            this.load(autoplay, false, getConfig().position);
        }).catch(error => notify(getMessages()[storageKey(error) ?? "restoreError"]));
        return () => {
            ++this.version;
            this.release();
        };
    }

    private release() {
        this.detachSource?.();
        this.detachSource = undefined;
        if (this.media) {
            this.media.pause();
            this.media.removeAttribute("src");
            this.media.load();
            this.media = undefined;
        }
    }

    private persist() {
        const ids = this.queue.list;
        this.update({ ids, canUndo: !!this.undoQueue });
        library.saveQueue([...ids]).catch(error => notify(getMessages()[storageKey(error) ?? "queueError"]));
    }

    playCollection(ids: readonly number[], playlistId?: number) {
        if (!ids.length) return;
        this.undoQueue = undefined;
        this.pendingPlaylist = playlistId;
        this.queue.restore(ids);
        this.persist();
        this.load(true);
    }

    select(id: number) {
        if (!this.queue.list.includes(id)) return;
        this.queue.current = id;
        this.load(true);
    }

    append(ids: number[]) {
        if (!ids.length) return;
        const first = !this.queue.current;
        this.undoQueue = undefined;
        this.queue.restore([...this.queue.list, ...ids], this.queue.current);
        this.persist();
        if (first) this.load(false);
        notify(getMessages().queued);
    }

    add(id: number, next = false) {
        const first = !this.queue.current;
        const previous = this.queue.list;
        this.queue.add(id, next);
        if (previous === this.queue.list) return notify(getMessages().alreadyQueued);
        this.undoQueue = undefined;
        this.persist();
        if (first) this.load(true);
        notify(next && !first ? getMessages().playingNext : getMessages().queued);
    }

    undo() {
        const previous = this.undoQueue;
        if (!previous) return;
        const current = this.queue.current;
        this.undoQueue = undefined;
        this.queue.restore(previous.ids, previous.current);
        this.persist();
        if (current !== this.queue.current) this.load(this.wantsPlay);
    }

    remove(id: number) {
        this.undoQueue = { ids: this.queue.list, current: this.queue.current };
        const wasCurrent = this.queue.current === id;
        this.queue.remove(id);
        this.persist();
        if (wasCurrent) this.load(this.wantsPlay);
    }

    clear() {
        this.undoQueue = { ids: this.queue.list, current: this.queue.current };
        this.queue.restore([]);
        this.persist();
        this.load(false);
    }

    move(id: number, target: number) {
        this.undoQueue = undefined;
        this.queue.move(id, target);
        this.persist();
    }

    shuffle() {
        this.undoQueue = undefined;
        this.queue.shuffle();
        this.persist();
        notify(getMessages().shuffled);
    }

    step(delta: 1 | -1) {
        if (this.queue.step(delta, getConfig().loop)) this.load(true);
    }

    private load(play: boolean, recovering = false, resume = 0) {
        const version = ++this.version;
        const current = this.queue.current;
        this.release();
        this.progress = undefined;
        if (!recovering) this.failed.clear();
        this.wantsPlay = !!current && play;
        configure({ lastPlayedSongId: current ?? null, position: resume });
        if ("mediaSession" in navigator) {
            navigator.mediaSession.metadata = null;
            navigator.mediaSession.playbackState = "none";
        }
        this.state = empty;
        this.update({ ids: this.queue.list, current, loading: !!current, canUndo: !!this.undoQueue });
        if (!current) {
            this.pendingPlaylist = undefined;
            return;
        }

        library.getSong(current).then(song => {
            if (this.version !== version) return;
            if (!song) return this.skipUnavailable();
            const { stremingQuality, server } = getConfig();
            const sources = mediaSources(song, stremingQuality, server, location.hostname);
            this.update({ song, duration: song.songLength || 0 });
            void this.setMetadata(song, version);
            this.trySource(sources, version, resume);
        }).catch(() => {
            if (this.version === version) this.skipUnavailable();
        });
    }

    // One pass per failed run, even if loop is enabled.
    private skipUnavailable() {
        this.release();
        if (this.queue.current) this.failed.add(this.queue.current);
        if (this.wantsPlay && this.failed.size < this.queue.list.length) {
            while (this.queue.step(1, getConfig().loop)) {
                if (!this.failed.has(this.queue.current!)) {
                    notify(getMessages().skipping);
                    this.load(true, true);
                    return;
                }
            }
        }
        this.wantsPlay = false;
        this.update({ source: undefined, paused: true, loading: false, error: true });
    }

    changeSource() {
        const { song } = this.state;
        if (!song || !this.media) return;
        const { stremingQuality, server } = getConfig();
        const sources = mediaSources(song, stremingQuality, server, location.hostname);
        if (sources[0]?.url === this.state.source?.url) return;
        const time = this.media.currentTime;
        this.release();
        this.update({ failedSources: [] });
        this.trySource(sources, this.version, time, this.progress);
    }

    private trySource(sources: MediaSource[], version: number, resume = 0, progress?: { id: Promise<number | undefined>; seconds: number }) {
        const source = sources.shift();
        if (!source) return this.skipUnavailable();
        const media = source.video ? this.video : this.audio;
        if (!media) return;
        this.media = media;
        this.update({ source, loading: this.wantsPlay, paused: true });
        this.volume();
        let timer: number | undefined;
        const events = new AbortController();
        const options = { signal: events.signal };
        const fallback = () => {
            if (events.signal.aborted || this.version !== version) return;
            const time = media.currentTime || resume;
            this.update({ failedSources: [...(this.state.failedSources ?? []), source.server + " · " + source.quality] });
            this.release();
            this.trySource(sources, version, time, progress);
        };
        const startTimeout = () => {
            clearTimeout(timer);
            timer = window.setTimeout(fallback, 15000);
        };
        let last: number | undefined;
        let saved = progress?.seconds ?? 0;
        const sample = (flush = false) => {
            if (!progress) return;
            if (last !== undefined && !media.seeking) progress.seconds += Math.max(0, media.currentTime - last);
            last = media.paused || media.seeking ? undefined : media.currentTime;
            const seconds = Math.round(progress.seconds * 100) / 100;
            if (seconds <= saved || (!flush && seconds - saved < 5)) return;
            saved = seconds;
            void progress.id.then(id => id ? db.listened.update(id, { seconds }) : 0)
                .catch(error => notify(getMessages()[storageKey(error) ?? "historyError"]));
        };
        this.detachSource = () => { sample(true); events.abort(); clearTimeout(timer); };
        media.addEventListener("seeking", () => { last = undefined; }, options);
        media.addEventListener("seeked", () => { if (!media.paused) last = media.currentTime; }, options);
        const remember = () => {
            sample(true);
            if (getConfig().lastPlayedSongId === this.queue.current) configure({ position: media.ended ? 0 : media.currentTime });
        };
        const rememberActive = () => { if (!media.paused) remember(); };
        window.addEventListener("pagehide", rememberActive, options);
        document.addEventListener("visibilitychange", () => { if (document.hidden) rememberActive(); }, options);
        media.addEventListener("error", fallback, options);
        media.addEventListener("loadedmetadata", () => {
            if (Number.isFinite(media.duration)) {
                this.update({ duration: media.duration });
                if (resume && resume < media.duration) media.currentTime = resume;
            }
        }, options);
        media.addEventListener("timeupdate", () => { sample(); this.update({ time: media.currentTime }); }, options);
        media.addEventListener("waiting", () => {
            if (this.wantsPlay) {
                this.update({ loading: true });
                startTimeout();
            }
        }, options);
        media.addEventListener("play", startTimeout, options);
        media.addEventListener("playing", () => {
            clearTimeout(timer);
            this.failed.clear();
            this.update({ paused: false, loading: false, error: undefined });
            if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
            last = media.currentTime;
            if (!progress) {
                const id = library.updateListenedSong(this.queue.current!).catch(() => {
                    notify(getMessages().historyError);
                    return undefined;
                });
                progress = { id, seconds: 0 };
                this.progress = progress;
                if (this.pendingPlaylist) {
                    library.updateListenedPlaylist(this.pendingPlaylist).catch(error => notify(getMessages()[storageKey(error) ?? "playlistHistoryError"]));
                    this.pendingPlaylist = undefined;
                }
            }
        }, options);
        media.addEventListener("pause", () => {
            remember();
            clearTimeout(timer);
            this.update({ paused: true, loading: false });
            if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
        }, options);
        media.addEventListener("ended", () => {
            sample(true);
            if (getConfig().repeatOne) return this.load(true);
            this.wantsPlay = false;
            this.step(1);
        }, options);
        media.src = source.url;
        media.load();
        if (this.wantsPlay) this.play();
    }

    play() {
        this.wantsPlay = true;
        if (this.state.error || this.media?.ended) return this.load(true);
        const media = this.media;
        if (!media) return;
        const binding = this.detachSource;
        media.play().catch((error: Error) => {
            if (binding !== this.detachSource || error.name === "AbortError") return;
            if (error.name === "NotAllowedError") {
                this.pause();
                notify(getMessages().autoplayBlocked);
            } else {
                media.dispatchEvent(new Event("error"));
            }
        });
    }

    pause() {
        this.wantsPlay = false;
        this.media?.pause();
        this.update({ paused: true, loading: false });
    }

    toggle() {
        if (this.state.paused && !this.state.loading) this.play();
        else this.pause();
    }

    seek(time: number) {
        if (this.media && this.state.duration && Number.isFinite(time)) {
            this.media.currentTime = Math.max(0, Math.min(time, this.state.duration));
            if (this.media.paused && getConfig().lastPlayedSongId === this.queue.current) configure({ position: this.media.currentTime });
        }
    }

    volume() {
        const { volume, muted } = getConfig();
        if (this.media) {
            this.media.volume = volume / 100;
            this.media.muted = muted;
        }
    }

    link() {
        if (this.state.source) void copyLink(this.state.source.url);
        else notify(getMessages().noLink);
    }

    async videoMode(mode: "pip" | "fullscreen") {
        const video = this.video;
        if (!video || this.media !== video) return notify(getMessages().selectVideo);
        try {
            if (mode === "pip") {
                if (document.pictureInPictureElement) await document.exitPictureInPicture();
                else await video.requestPictureInPicture();
            } else if (document.fullscreenElement) await document.exitFullscreen();
            else await video.requestFullscreen();
        } catch {
            notify(getMessages().videoUnavailable);
        }
    }

    private async setMetadata(song: JsonSong, version: number) {
        if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
        const metadata = new MediaMetadata({
            title: song.songName,
            artist: song.songArtist,
            album: song.animeJPName || song.animeENName,
            artwork: [{ src: import.meta.env.BASE_URL + "logo.png" }],
        });
        navigator.mediaSession.metadata = metadata;
        try {
            let cover = (await library.getThumbnail(song.annId))?.url;
            if (!cover && version === this.version) {
                cover = (await AnnApi().getAnimeData(song.annId)).image_cover;
                if (cover) await library.putThumbnail(song.annId, cover);
            }
            if (cover && version === this.version) metadata.artwork = [{ src: cover }];
        } catch {
            // Keep the local logo if the cover is missing or the API cannot be reached.
        }
    }
}

export const player = new Player();
export const usePlayback = () => useSyncExternalStore(player.subscribe, player.snapshot);
