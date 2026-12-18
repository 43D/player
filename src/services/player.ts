import { liveQuery } from "dexie";
import { recordListen, recordProgress } from "./database/history";
import { cancelAutomaticDownloads, downloadError, saveAudio } from "./database/offline";
import { storageKey } from "./database/storageErrors";
import { getMessages } from "../i18n/index.ts";
import { useSyncExternalStore } from "react";
import { db, library } from "./database/useDexieDB";
import { copyLink, notify } from "./feedback";
import type { JsonSong } from "./infra/AniSong/iAniSongApi";
import AnnApi from "./infra/Ann/AnnApi";
import { fileName, mediaSources, type MediaSource } from "./mediaSources";
import { configure, getConfig, subscribe } from "./preferences";
import UniqueNumberList from "./queue/UniqueNumberList";

type Progress = { id: Promise<number | undefined>; seconds: number };
type Playback = {
    session?: JsonSong[];
    sleep?: number;
    deadline?: number;
    waiting?: boolean;
    local?: boolean;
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
    private undoQueue?: { ids: readonly number[]; current?: number; time: number; play: boolean; progress?: Progress };
    private writing = 0;
    private revision = 0;
    private objectUrl?: string;
    private timer?: number;
    private progress?: Progress;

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
        ++this.version;
        let first = true;
        const watch = liveQuery(library.getQueue).subscribe({
            next: saved => {
                if (this.writing) return;
                this.sync(saved?.songsCollections ?? [], first);
                first = false;
            },
            error: error => notify(getMessages()[storageKey(error) ?? "restoreError"]),
        });
        const settings = subscribe(() => {
            this.volume();
            if (!getConfig().offlineMedia) cancelAutomaticDownloads();
            if (getConfig().privateListening) this.pendingPlaylist = undefined;
        });
        const online = () => {
            if (this.state.waiting && this.wantsPlay && getConfig().reconnect) this.play();
        };
        window.addEventListener("online", online);
        return () => {
            watch.unsubscribe();
            settings();
            window.removeEventListener("online", online);
            ++this.version;
            this.release();
        };
    }

    private sync(ids: number[], first = false) {
        if (ids.join() === this.queue.list.join()) return;
        const current = this.queue.current;
        const config = getConfig();
        this.queue.restore(ids, current ?? config.lastPlayedSongId);
        this.undoQueue = undefined;
        if (current === this.queue.current) return this.update({ ids: this.queue.list, canUndo: false });
        const resume = this.queue.current === config.lastPlayedSongId ? config.position : 0;
        this.load(first ? config.autoplay : this.wantsPlay, false, resume, undefined, true);
    }

    setSleep(sleep: number) {
        clearTimeout(this.timer);
        const deadline = sleep > 0 ? Date.now() + sleep * 60000 : undefined;
        this.update({ sleep, deadline });
        if (deadline) this.timer = window.setTimeout(() => {
            this.pause();
            this.setSleep(0);
        }, sleep * 60000);
    }

    private release() {
        if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
        this.objectUrl = undefined;
        this.detachSource?.();
        this.detachSource = undefined;
        if (this.media) {
            this.media.pause();
            this.media.removeAttribute("src");
            this.media.load();
            this.media = undefined;
        }
    }

    private persist(rebase?: (queue: UniqueNumberList) => void) {
        const before = this.state.ids;
        const current = this.state.current;
        const ids = this.queue.list;
        const revision = ++this.revision;
        this.writing++;
        this.update({ ids, canUndo: !!this.undoQueue });
        // Apply a concurrent edit to the latest stored sequence inside the same transaction.
        library.saveQueue(saved => {
            if (saved.join() === before.join()) return ids;
            if (!rebase) return saved;
            const queue = new UniqueNumberList();
            queue.restore(saved, current);
            rebase(queue);
            return queue.list;
        }).finally(async () => {
            if (--this.writing) return;
            const saved = await library.getQueue();
            if (revision === this.revision) this.sync(saved?.songsCollections ?? []);
        }).catch(error => notify(getMessages()[storageKey(error) ?? "queueError"]));
    }

    playCollection(ids: readonly number[], playlistId?: number) {
        if (!ids.length) return;
        this.undoQueue = undefined;
        this.pendingPlaylist = playlistId;
        this.queue.restore(ids);
        this.persist(queue => queue.restore(ids));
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
        this.persist(queue => queue.restore([...queue.list, ...ids], queue.current));
        if (first) this.load(false);
        notify(getMessages().queued);
    }

    add(id: number, next = false) {
        const first = !this.queue.current;
        const previous = this.queue.list;
        this.queue.add(id, next);
        if (previous === this.queue.list) return notify(getMessages().alreadyQueued);
        this.undoQueue = undefined;
        this.persist(queue => queue.add(id, next));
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
        if (current !== this.queue.current) this.load(previous.play, false, previous.time, previous.progress);
    }

    remove(id: number) {
        this.removeMany([id]);
    }

    removeMany(ids: readonly number[]) {
        const current = this.queue.current;
        this.undoQueue = { ids: this.queue.list, current, time: this.media?.currentTime ?? this.state.time,
            play: this.wantsPlay, progress: this.progress };
        const remove = (queue: UniqueNumberList) => queue.removeMany(ids);
        remove(this.queue);
        this.persist(remove);
        if (current !== this.queue.current) this.load(this.wantsPlay);
    }

    clear() {
        this.removeMany(this.queue.list);
    }

    move(id: number, target: number) {
        this.undoQueue = undefined;
        this.queue.move(id, target);
        this.persist(queue => queue.move(id, target));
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

    private load(play: boolean, recovering = false, resume = 0, progress?: Progress, passive = false) {
        const version = ++this.version;
        const current = this.queue.current;
        this.release();
        this.progress = progress;
        if (!recovering) this.failed.clear();
        this.wantsPlay = !!current && play;
        if (!passive) configure({ lastPlayedSongId: current ?? null, position: resume });
        if ("mediaSession" in navigator) {
            navigator.mediaSession.metadata = null;
            navigator.mediaSession.playbackState = "none";
        }
        const { session, sleep, deadline } = this.state;
        this.state = { ...empty, time: resume, session, sleep, deadline };
        this.update({ ids: this.queue.list, current, loading: !!current, canUndo: !!this.undoQueue });
        if (!current) {
            this.pendingPlaylist = undefined;
            return;
        }

        Promise.all([library.getSong(current), db.media.get(current)]).then(([song, cached]) => {
            if (this.version !== version) return;
            if (!song) return this.skipUnavailable();
            const { stremingQuality, server } = getConfig();
            const sources = mediaSources(song, stremingQuality, server, location.hostname);
            this.update({ song, duration: song.songLength || 0 });
            void this.setMetadata(song, version);
            const match = cached && sources.find(src => fileName(src.url) === fileName(cached.url));
            if (cached && (!navigator.onLine || match?.quality === sources[0]?.quality)) {
                this.objectUrl = URL.createObjectURL(cached.blob);
                sources.unshift(match ?? { url: cached.url, video: cached.video, quality: cached.video ? "MQ" : "AQ", server });
            } else if (!navigator.onLine) return this.skipUnavailable();
            this.trySource(sources, version, resume, progress);
        }).catch(() => {
            if (this.version === version) this.skipUnavailable();
        });
    }

    // One pass per failed run, even if loop is enabled.
    private skipUnavailable() {
        this.release();
        if (!navigator.onLine) {
            return this.update({ source: undefined, paused: true, loading: false, error: true, waiting: this.wantsPlay });
        }
        if (this.queue.current) void db.songs.where("annSongId").equals(this.queue.current).modify(song => { song.failedAt = new Date().toISOString(); }).catch(() => undefined);
        if (this.queue.current) this.failed.add(this.queue.current);
        if (this.wantsPlay && getConfig().skipMissing && this.failed.size < this.queue.list.length) {
            while (this.queue.step(1, getConfig().loop && this.state.sleep !== -2)) {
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

    private trySource(sources: MediaSource[], version: number, resume = 0, progress?: Progress) {
        const source = sources.shift();
        if (!source) return this.skipUnavailable();
        const media = source.video ? this.video : this.audio;
        if (!media) return;
        this.media = media;
        this.update({ source, local: !!this.objectUrl, loading: this.wantsPlay, paused: true });
        this.volume();
        let timer: number | undefined;
        const events = new AbortController();
        const options = { signal: events.signal };
        const fallback = () => {
            if (events.signal.aborted || this.version !== version) return;
            const time = media.currentTime || resume;
            this.update({ failedSources: [...(this.state.failedSources ?? []), source.server + " · " + source.quality] });
            this.release();
            if (!navigator.onLine) return this.skipUnavailable();
            this.trySource(sources, version, time, progress);
        };
        const startTimeout = () => {
            clearTimeout(timer);
            timer = window.setTimeout(fallback, 15000);
        };
        let last: number | undefined;
        let saved = progress?.seconds ?? 0;
        const sample = (flush = false) => {
            if (!progress || getConfig().privateListening) { last = undefined; return; }
            if (last !== undefined && !media.seeking) progress.seconds += Math.max(0, media.currentTime - last);
            last = media.paused || media.seeking ? undefined : media.currentTime;
            const seconds = Math.round(progress.seconds * 100) / 100;
            if (seconds <= saved || (!flush && seconds - saved < 5)) return;
            saved = seconds;
            void progress.id.then(id => id ? recordProgress(id, seconds) : undefined)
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
        let checkpoint = resume;
        media.addEventListener("timeupdate", () => {
            sample();
            this.update({ time: media.currentTime });
            if (!media.paused && Math.abs(media.currentTime - checkpoint) >= 5) {
                checkpoint = media.currentTime;
                if (getConfig().lastPlayedSongId === this.queue.current) configure({ position: checkpoint });
            }
        }, options);
        media.addEventListener("waiting", () => {
            if (this.wantsPlay) {
                this.update({ loading: true });
                startTimeout();
            }
        }, options);
        media.addEventListener("play", startTimeout, options);
        const saveCurrent = () => {
            if (!this.objectUrl && this.state.song && getConfig().offlineMedia) {
                void saveAudio(this.state.song, "automatic", source.server).catch(error => notify(getMessages()[downloadError(error)]));
            }
        };
        const startHistory = () => {
            if (getConfig().privateListening) {
                this.pendingPlaylist = undefined;
                return;
            }
            last = media.currentTime;
            if (!progress) {
                if (this.state.song) this.update({ session: [this.state.song, ...this.state.session ?? []] });
                const id = recordListen(this.queue.current!).catch(() => {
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
        };
        let previous = getConfig();
        const unsubscribe = subscribe(() => {
            const config = getConfig();
            if (!media.paused && !this.state.paused) {
                if (!previous.offlineMedia && config.offlineMedia) saveCurrent();
                if (previous.privateListening && !config.privateListening) startHistory();
                if (config.privateListening) last = undefined;
            }
            previous = config;
        });
        events.signal.addEventListener("abort", unsubscribe, { once: true });
        media.addEventListener("playing", () => {
            clearTimeout(timer);
            this.failed.clear();
            if (this.state.song?.failedAt) void db.songs.where("annSongId").equals(this.queue.current!)
                .modify(song => { delete song.failedAt; }).catch(() => undefined);
            this.update({ paused: false, loading: false, error: undefined });
            if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
            if (getConfig().lastPlayedSongId !== this.queue.current) {
                configure({ lastPlayedSongId: this.queue.current, position: media.currentTime });
            }
            saveCurrent();
            startHistory();
        }, options);
        media.addEventListener("pause", () => {
            remember();
            clearTimeout(timer);
            this.update({ paused: true, loading: false });
            if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
        }, options);
        media.addEventListener("ended", () => {
            sample(true);
            const stop = this.state.sleep;
            if (stop === -1 || (stop === -2 && this.queue.current === this.queue.list.at(-1))) {
                this.setSleep(0);
                return this.pause();
            }
            if (stop !== -2 && getConfig().repeatOne) return this.load(true);
            this.wantsPlay = false;
            this.step(1);
        }, options);
        media.src = this.objectUrl ?? source.url;
        media.load();
        if (this.wantsPlay) this.play();
    }

    play() {
        this.wantsPlay = true;
        if (this.state.error) return this.load(true, false, this.state.time, this.progress);
        if (this.media?.ended) return this.load(true);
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
        this.update({ paused: true, loading: false, waiting: false });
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
            if (!cover && version === this.version && navigator.onLine) {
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
