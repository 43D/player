import { useLayoutEffect, useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DownloadAudio from "../card/DownloadAudio";
import { player, usePlayback } from "../../services/player";
import { configure, useConfig, useMessages } from "../../services/preferences";
import { secondToTimer } from "../../services/mediaSources";
import { mute, setQuality, setVolume, toggleLoop, type Panel } from "./controls";

type Props = { panel: Panel; toggle: (panel: Panel) => void };

const menuPosition = JSON.stringify({ modifiers: [
    { name: "preventOverflow", options: { padding: 8 } },
    { name: "offset", options: { offset: [0, 6] } },
] });

export default function PlayerController({ panel, toggle }: Props) {
    const t = useMessages();
    const qualities = { AQ: t.audioOnly, MQ: "480p", HQ: "720p" } as const;
    const servers = { EU1: t.europe, ANW: t.west, ANE: t.east } as const;
    const bottom = useRef<HTMLElement>(null);
    const config = useConfig();
    const { sleep = 0, deadline, waiting, local, failedSources, time, duration, song, paused, source, loading, error, current, ids } = usePlayback();
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        if (!deadline) return;
        const timer = window.setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(timer);
    }, [deadline]);
    const countdown = deadline && secondToTimer(Math.min(sleep * 60, Math.ceil((deadline - now) / 1000)));
    const remaining = config.secondsMode === "remaining";
    const artist = song?.artists[0];
    const artistName = song?.songArtist || artist?.names[0];
    const anime = (config.japaneseTitles && song?.animeJPName) || song?.animeENName || song?.animeJPName;
    useLayoutEffect(() => {
        const menu = bottom.current!;
        const observer = new ResizeObserver(() => {
            document.documentElement.style.setProperty("--player-height", menu.offsetHeight + "px");
        });
        observer.observe(menu);
        return () => observer.disconnect();
    }, []);
    return <footer id="bottom-menu" ref={bottom} className="fixed-bottom bg-body border-top p-2">
        {error && <div role="alert" className="text-center text-danger">{t.retryTrack}
            {waiting && config.reconnect && <button className="btn btn-sm btn-outline-secondary ms-2" onClick={() => player.pause()}>{t.stopRetry}</button>}</div>}
        <div className="d-flex flex-column flex-md-row gap-2 align-items-center">
            <div className="track-info px-2">
                <div className="d-flex align-items-center gap-2 small">
                    <span id="time">{secondToTimer(time)}</span>
                    <input type="range" className="flex-grow-1" id="timeline-now" aria-label={t.seek} min="0"
                        max={duration || 1} value={Math.min(time, duration)} step="0.1" disabled={!duration}
                        onChange={event => player.seek(event.target.valueAsNumber)} />
                    <button id="duration" className="btn btn-sm p-0" aria-label={t.toggleTime}
                        onClick={() => configure({ secondsMode: remaining ? "total" : "remaining" })}>
                        {remaining && "−"}{secondToTimer(remaining ? duration - time : duration)}
                    </button>
                </div>
                <div className="track-meta">
                    {song ? <>
                        <div className="track-credits">
                            <Link className="track-title text-truncate fw-semibold text-body" title={song.songName}
                                to={"/anime/" + song.annId}>{song.songName}</Link>
                            {artistName && <span className="track-artist small text-body-secondary">
                                <i className="bi bi-mic" aria-hidden="true" />
                                {artist ? <Link className="text-truncate" title={artistName} to={"/artist/" + artist.id}>
                                    {artistName}
                                </Link> : <span className="text-truncate" title={artistName}>{artistName}</span>}
                            </span>}
                            <DownloadAudio song={song} />
                        </div>
                        {config.playerAnime !== "never" && anime && <Link data-mode={config.playerAnime}
                            className="track-anime small" title={anime} to={"/anime/" + song.annId}>
                            <i className="bi bi-tv" aria-hidden="true" />
                            <span className="text-truncate">{anime}</span>
                        </Link>}
                    </> : <span className="text-body-secondary small">{loading ? t.loading : t.noTrack}</span>}
                </div>
            </div>
            <div className="player-buttons d-flex flex-wrap justify-content-center align-items-center gap-1">
                <div className="dropup">
                    <button className="btn btn-outline-secondary rounded-circle" data-bs-toggle="dropdown" data-bs-auto-close="outside"
                        data-bs-popper-config={menuPosition} id="btn-volume" aria-label={t.volume}>
                        <i aria-hidden="true" className={config.muted || !config.volume ? "bi bi-volume-mute" : "bi bi-volume-up"} />
                    </button>
                    <div className="dropdown-menu dropdown-menu-end p-2" id="menu-volume">
                        <div className="d-flex align-items-center gap-2">
                            <button className="btn btn-sm btn-outline-secondary" id="volume-mute" aria-label={t.mute} aria-pressed={config.muted} onClick={mute}><i aria-hidden="true" className="bi bi-volume-mute" /></button>
                            <input id="volume" type="range" min="0" max="100" aria-label={t.volume} value={config.volume} onChange={e => setVolume(e.target.valueAsNumber)} />
                            <small style={{ minWidth: "40px" }}>{config.volume}%</small>
                        </div>
                    </div>
                </div>
                <button id="btn-preview" className="btn btn-outline-secondary rounded-circle" aria-label={t.prevTrack} disabled={!current} onClick={() => player.step(-1)}><i aria-hidden="true" className="bi bi-skip-start-fill" /></button>
                <button id="btn-play" className="btn btn-accent rounded-circle" aria-label={paused && !loading ? t.play : t.pause} disabled={!current} onClick={() => player.toggle()}>
                    {loading ? <span className="spinner-border spinner-border-sm" /> : <i aria-hidden="true" className={paused ? "bi bi-play-fill" : "bi bi-pause-fill"} />}
                </button>
                <button id="btn-next" className="btn btn-outline-secondary rounded-circle" aria-label={t.nextTrack} disabled={!current} onClick={() => player.step(1)}><i aria-hidden="true" className="bi bi-skip-end-fill" /></button>
                <div className="dropup">
                    <button id="btn-more" className="btn btn-outline-secondary rounded-circle" aria-label={t.options}
                        data-bs-toggle="dropdown" data-bs-auto-close="outside" data-bs-popper-config={menuPosition}>
                        <i aria-hidden="true" className="bi bi-three-dots" />
                    </button>
                    <div className="dropdown-menu dropdown-menu-end p-2" id="menu-more">
                        <button id="btn-random" className="dropdown-item" disabled={ids.length < 2} onClick={() => player.shuffle()}><i aria-hidden="true" className="bi bi-shuffle me-2" />{t.shuffleQueue}</button>
                        <button className={`dropdown-item ${config.loop ? "active" : ""}`} aria-pressed={config.loop} onClick={toggleLoop}><i aria-hidden="true" className="bi bi-repeat me-2" />{t.loop}</button>
                        <button className={"dropdown-item" + (config.repeatOne ? " active" : "")} aria-pressed={config.repeatOne}
                            onClick={() => configure({ repeatOne: !config.repeatOne, loop: false })}>
                            <i className="bi bi-repeat-1 me-2" aria-hidden="true" />{t.repeatOne}
                        </button>
                        <label className="sleep-timer d-flex flex-wrap gap-2 align-items-center justify-content-between my-1 small">
                            <span>{t.sleepTimer}</span>
                            <select className="form-select form-select-sm w-auto" value={sleep} onChange={e => player.setSleep(+e.target.value)}>
                                <option value="-1">{t.endTrack}</option><option value="-2">{t.endQueue}</option>
                                {[0, 5, 10, 15, 30, 45, 60, 90].map(n => <option key={n} value={n}>{n ? n + " min" : t.off}</option>)}
                            </select>
                        </label>
                        {countdown && <output className="d-block text-center">{countdown}</output>}
                        <button className="dropdown-item" id="btn-link" disabled={!source} onClick={() => player.link()}><i aria-hidden="true" className="bi bi-link-45deg me-2" />{t.getLink}</button>
                        <hr className="dropdown-divider" />
                        <fieldset>
                            <legend className="dropdown-header">{t.quality}</legend>
                            {(Object.keys(qualities) as (keyof typeof qualities)[]).map((key, i) =>
                                <label className="dropdown-item" key={key}>
                                    <input type="radio" className="me-2" name="quality" id={"radio-streming-quality-option" + (i + 1)}
                                        checked={config.stremingQuality === key} onChange={() => setQuality(key)} />{qualities[key]}
                                </label>)}
                        </fieldset>
                        <fieldset>
                            <legend className="dropdown-header">{t.server}</legend>
                            {(Object.keys(servers) as (keyof typeof servers)[]).map((key, i) =>
                                <label className="dropdown-item" key={key}>
                                    <input type="radio" name="server" className="me-2" id={"radio-server-option" + (i + 1)}
                                        checked={config.server === key} onChange={() => { configure({ server: key }); player.changeSource(); }} />{servers[key]}
                                </label>)}
                        </fieldset>
                        {!!failedSources?.length && <details className="small px-3 text-danger">
                            <summary>{t.failedSources}</summary>{failedSources.join(", ")}
                        </details>}
                        {source && <small className="d-block px-3">{t.now} {qualities[source.quality]} · {local ? t.downloads : servers[source.server]}</small>}
                    </div>
                </div>
                <button aria-label={t.showVideo} className="btn btn-outline-secondary rounded-circle" aria-pressed={panel === "video"} disabled={!source?.video} onClick={() => toggle("video")}><i aria-hidden="true" className="bi bi-film" /></button>
                <button id="btn-list-collapse" className="btn btn-outline-secondary rounded-pill" aria-label={t.queue + " " + ids.length} aria-pressed={panel === "queue"} onClick={() => toggle("queue")}>
                    <i className="bi bi-music-note-list" aria-hidden="true" />
                    <span>{t.queue}</span> <small>{ids.length}</small>
                </button>
            </div>
        </div>
    </footer>;
}
