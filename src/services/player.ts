import { useSyncExternalStore } from "react";
import { library } from "./database/useDexieDB";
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
    error?: string;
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
            this.load(autoplay);
        }).catch(() => notify("Could not restore the queue."));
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
        this.update({ ids });
        library.saveQueue([...ids]).catch(() => notify("Could not save the queue."));
    }

    playCollection(ids: readonly number[], playlistId?: number) {
        if (!ids.length) return;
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

    add(id: number, next = false) {
        const first = !this.queue.current;
        const previous = this.queue.list;
        this.queue.add(id, next);
        if (previous === this.queue.list) return notify("Already in the queue.");
        this.persist();
        if (first) this.load(true);
        notify(next && !first ? "Playing next." : "Added to queue.");
    }

    remove(id: number) {
        const wasCurrent = this.queue.current === id;
        this.queue.remove(id);
        this.persist();
        if (wasCurrent) this.load(this.wantsPlay);
    }

    clear() {
        this.queue.restore([]);
        this.persist();
        this.load(false);
    }

    shuffle() {
        this.queue.shuffle();
        this.persist();
        notify("Queue shuffled.");
    }

    step(delta: 1 | -1) {
        if (this.queue.step(delta, getConfig().loop)) this.load(true);
    }

    private load(play: boolean, recovering = false) {
        const version = ++this.version;
        const current = this.queue.current;
        this.release();
        if (!recovering) this.failed.clear();
        this.wantsPlay = !!current && play;
        configure({ lastPlayedSongId: current ?? null });
        if ("mediaSession" in navigator) {
            navigator.mediaSession.metadata = null;
            navigator.mediaSession.playbackState = "none";
        }
        this.state = empty;
        this.update({ ids: this.queue.list, current, loading: !!current });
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
            this.trySource(sources, version);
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
                    notify("Track unavailable. Skipping to the next song.");
                    this.load(true, true);
                    return;
                }
            }
        }
        this.wantsPlay = false;
        this.update({ source: undefined, paused: true, loading: false, error: "Track unavailable. Press Play to retry." });
    }

    private trySource(sources: MediaSource[], version: number, resume = 0, counted = false) {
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
            this.release();
            this.trySource(sources, version, time, counted);
        };
        const startTimeout = () => {
            clearTimeout(timer);
            timer = window.setTimeout(fallback, 15000);
        };
        this.detachSource = () => { events.abort(); clearTimeout(timer); };
        media.addEventListener("error", fallback, options);
        media.addEventListener("loadedmetadata", () => {
            if (Number.isFinite(media.duration)) {
                this.update({ duration: media.duration });
                if (resume && resume < media.duration) media.currentTime = resume;
            }
        }, options);
        media.addEventListener("timeupdate", () => this.update({ time: media.currentTime }), options);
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
            if (!counted) {
                counted = true;
                library.updateListenedSong(this.queue.current!).catch(() => notify("Could not save playback history."));
                if (this.pendingPlaylist) {
                    library.updateListenedPlaylist(this.pendingPlaylist).catch(() => notify("Could not save playlist history."));
                    this.pendingPlaylist = undefined;
                }
            }
        }, options);
        media.addEventListener("pause", () => {
            clearTimeout(timer);
            this.update({ paused: true, loading: false });
            if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
        }, options);
        media.addEventListener("ended", () => {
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
                notify("Autoplay blocked. Press Play to continue.");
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
        else notify("No media link available.");
    }

    async videoMode(mode: "pip" | "fullscreen") {
        const video = this.video;
        if (!video || this.media !== video) return notify("Select video quality and play a video first.");
        try {
            if (mode === "pip") {
                if (document.pictureInPictureElement) await document.exitPictureInPicture();
                else await video.requestPictureInPicture();
            } else if (document.fullscreenElement) await document.exitFullscreen();
            else await video.requestFullscreen();
        } catch {
            notify("This video mode is unavailable in your browser.");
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
