import LayoutSettings from "./LayoutSettings";
import DataTools from "./DataTools";
import DownloadStorage from "../DownloadStorage";
import { useEffect, useState } from "react";
import { db } from "../../services/database/useDexieDB";
import { configure, useConfig, useMessages } from "../../services/preferences";
import { player } from "../../services/player";
import { catalog } from "../../i18n";
import { detectLanguage, languages, accents, defaults, filters, type Filters, type ConfigData } from "../../services/settings";

interface InstallPrompt extends Event {
    prompt: () => Promise<void>;
}

export default function ConfigsModal() {
    const t = useMessages();
    const labels: Record<keyof Filters, string> = {
        anime: t.Anime, artist: t.Artist, role: t.artistRole, playlist: t.playlist,
        search: t.searchPage, season: t.season, recap: t.recapOrder,
    };
    const [install, setInstall] = useState<InstallPrompt>();
    const config = useConfig();
    useEffect(() => {
        const save = (event: Event) => {
            event.preventDefault();
            setInstall(event as InstallPrompt);
        };
        window.addEventListener("beforeinstallprompt", save);
        return () => window.removeEventListener("beforeinstallprompt", save);
    }, []);

    async function clear() {
        if (!confirm(t.confirmClear)) return;
        player.pause();
        try {
            await db.delete();
            for (const key of ["config", "configs", "bottomMenuHeight"]) localStorage.removeItem(key);
            location.reload();
        } catch {
            alert(t.clearError);
        }
    }

    return <div className="modal fade" id="configsModal" tabIndex={-1} aria-labelledby="settings-title">
        <div className="modal-dialog modal-dialog-scrollable">
            <div className="modal-content">
                <div className="modal-header">
                    <h2 className="modal-title fs-5" id="settings-title">{t.settings}</h2>
                    <button className="btn-close" data-bs-dismiss="modal" aria-label={t.close} />
                </div>
                <div className="modal-body">
                    {install && <button className="btn btn-sm btn-accent mb-3" onClick={() => {
                        void install.prompt();
                        setInstall(undefined);
                    }}>{t.install}</button>}
                    <label className="w-100 mb-3">{t.theme}
                        <select className="form-select" value={config.theme} onChange={e => configure({ theme: e.target.value as ConfigData["theme"] })}>
                            <option value="dark">{t.dark}</option>
                            <option value="light">{t.light}</option>
                            <option value="system">{t.system}</option>
                        </select>
                    </label>
                    <label className="w-100 mb-3" htmlFor="language">{t.language}
                        <select id="language" className="form-select" value={config.automaticLanguage ? "auto" : config.language}
                            onChange={e => configure({ language: e.target.value === "auto" ? detectLanguage(navigator.languages)
                                : e.target.value as ConfigData["language"], automaticLanguage: e.target.value === "auto" })}>
                            <option value="auto">{t.automatic}</option>
                            {languages.map(code => <option key={code} value={code} lang={catalog[code].locale}>
                                {catalog[code].languageName}
                            </option>)}
                        </select>
                    </label>
                    <fieldset className="mb-3">
                        <legend className="fs-6 mb-2">{t.accent}</legend>
                        <div className="accent-options">
                            {accents.map(color => <button key={color} className="accent-choice" data-accent={color}
                                aria-label={t[color]} title={t[color]} aria-pressed={color === config.accent}
                                onClick={() => configure({ accent: color })}>
                                {color === config.accent && <i className="bi bi-check-lg" aria-hidden="true" />}
                            </button>)}
                            <span className="small text-body-secondary">{t[config.accent]}</span>
                        </div>
                    </fieldset>
                    <label className="w-100 mb-3">{t.playerAnime}
                        <select id="player-anime" className="form-select" value={config.playerAnime}
                            onChange={event => configure({ playerAnime: event.target.value as ConfigData["playerAnime"] })}>
                            <option value="auto">{t.playerAnimeAuto}</option>
                            <option value="always">{t.playerAnimeAlways}</option>
                            <option value="never">{t.playerAnimeNever}</option>
                        </select>
                    </label>
                    {([
                        ["disableTitles", "disabled-titles", t.hideTitles],
                        ["autoplay", "autoplay", t.autoplay],
                        ["skipMissing", "skip-missing", t.skipMissing],
                        ["reconnect", "reconnect", t.reconnect],
                        ["privateListening", "private", t.privateListening],
                        ["offlineMedia", "offline-media", t.offlineMedia],
                    ] as const).map(([key, id, title]) =>
                        <label className="form-check form-switch" key={key}>
                            <input className="form-check-input" type="checkbox" role="switch" id={"switch-" + id} checked={config[key]} onChange={e => configure({ [key]: e.target.checked })} />
                            {title}
                        </label>)}
                    <DownloadStorage settings />
                    <hr />
                    <div className="d-flex align-items-center justify-content-between mb-2">
                        <h3 className="h6 mb-0">{t.defaults}</h3>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => configure({ filters: defaults })}>{t.reset}</button>
                    </div>
                    <div className="row g-2">
                        {(Object.keys(labels) as (keyof Filters)[]).map(key =>
                            <label className="col-6 small" key={key}>{labels[key]}
                                <select id={"default-" + key} className="form-select form-select-sm mt-1" value={config.filters[key]}
                                    onChange={event => configure({ filters: { ...config.filters, [key]: event.target.value } })}>
                                    {filters[key].map(option => <option key={option} value={option}>{t[option]}</option>)}
                                </select>
                            </label>)}
                    </div>
                    <hr />
                    <LayoutSettings />
                    <DataTools />
                    <p className="small">{t.musicData} <a href="https://anisongdb.com/" target="_blank" rel="noreferrer">AniSong Database</a>.</p>
                    <button className="btn btn-sm btn-outline-danger" onClick={clear}>{t.clearAll}</button>
                </div>
            </div>
        </div>
    </div>;
}
