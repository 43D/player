import LayoutSettings from "./LayoutSettings";
import DataTools from "./DataTools";
import DownloadStorage from "../DownloadStorage";
import { useEffect, useId, useState, type ReactNode } from "react";
import { configure, useConfig, useMessages } from "../../services/preferences";
import { catalog } from "../../i18n";
import { detectLanguage, languages, accents, defaults, filters, type Filters, type ConfigData } from "../../services/settings";

interface InstallPrompt extends Event {
    prompt: () => Promise<void>;
}

function SettingsGroup({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
    const id = useId();
    return <section className="settings-group" aria-labelledby={id}>
        <h3 className="h6 fw-semibold mb-3" id={id}>
            <i className={"bi bi-" + icon + " me-2"} aria-hidden="true" />{title}
        </h3>
        {children}
    </section>;
}

type SwitchKey = "disableTitles" | "autoplay" | "skipMissing" | "reconnect" | "privateListening" | "offlineMedia";

function ConfigSwitch({ id, setting, label }: { id: string; setting: SwitchKey; label: string }) {
    const config = useConfig();
    return <label className="form-check form-switch">
        <input className="form-check-input" type="checkbox" role="switch" id={"switch-" + id}
            checked={config[setting]} onChange={e => configure({ [setting]: e.target.checked })} />
        {label}
    </label>;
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

    return <div className="modal fade" id="configsModal" tabIndex={-1} aria-labelledby="settings-title">
        <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">
                <div className="modal-header">
                    <h2 className="modal-title fs-5" id="settings-title">{t.settings}</h2>
                    <button className="btn-close" data-bs-dismiss="modal" aria-label={t.close} />
                </div>
                <div className="modal-body bg-body-tertiary">
                    {install && <button className="btn btn-sm btn-accent mb-3" onClick={() => {
                        void install.prompt();
                        setInstall(undefined);
                    }}>{t.install}</button>}
                    <div className="settings-grid">
                        <SettingsGroup title={t.appearance} icon="palette">
                            <div className="settings-appearance mb-3">
                                <label className="small">{t.theme}
                                    <select className="form-select form-select-sm mt-1" value={config.theme} onChange={e => configure({ theme: e.target.value as ConfigData["theme"] })}>
                                        <option value="dark">{t.dark}</option>
                                        <option value="light">{t.light}</option>
                                        <option value="system">{t.system}</option>
                                    </select>
                                </label>
                                <label className="small" htmlFor="language">{t.language}
                                    <select id="language" className="form-select form-select-sm mt-1" value={config.automaticLanguage ? "auto" : config.language}
                                        onChange={e => configure({ language: e.target.value === "auto" ? detectLanguage(navigator.languages)
                                            : e.target.value as ConfigData["language"], automaticLanguage: e.target.value === "auto" })}>
                                        <option value="auto">{t.automatic}</option>
                                        {languages.map(code => <option key={code} value={code} lang={catalog[code].locale}>
                                            {catalog[code].languageName}
                                        </option>)}
                                    </select>
                                </label>
                            </div>
                            <fieldset className="mb-3">
                                <legend className="small mb-2">{t.accent}</legend>
                                <div className="accent-options">
                                    {accents.map(color => <button key={color} className="accent-choice" data-accent={color}
                                        aria-label={t[color]} title={t[color]} aria-pressed={color === config.accent}
                                        onClick={() => configure({ accent: color })}>
                                        {color === config.accent && <i className="bi bi-check-lg" aria-hidden="true" />}
                                    </button>)}
                                    <span className="small text-body-secondary">{t[config.accent]}</span>
                                </div>
                            </fieldset>
                            <ConfigSwitch setting="disableTitles" id="disabled-titles" label={t.hideTitles} />
                        </SettingsGroup>
                        <SettingsGroup title={t.playback} icon="play-circle">
                            <label className="w-100 small mb-3">{t.playerAnime}
                                <select id="player-anime" className="form-select form-select-sm mt-1" value={config.playerAnime}
                                    onChange={event => configure({ playerAnime: event.target.value as ConfigData["playerAnime"] })}>
                                    <option value="auto">{t.playerAnimeAuto}</option>
                                    <option value="always">{t.playerAnimeAlways}</option>
                                    <option value="never">{t.playerAnimeNever}</option>
                                </select>
                            </label>
                            <ConfigSwitch setting="autoplay" id="autoplay" label={t.autoplay} />
                            <ConfigSwitch setting="skipMissing" id="skip-missing" label={t.skipMissing} />
                            <ConfigSwitch setting="reconnect" id="reconnect" label={t.reconnect} />
                            <ConfigSwitch setting="privateListening" id="private" label={t.privateListening} />
                        </SettingsGroup>
                        <SettingsGroup title={t.homeSections} icon="house-door">
                            <LayoutSettings />
                        </SettingsGroup>
                        <SettingsGroup title={t.defaults} icon="funnel">
                            <div className="settings-fields">
                                {(Object.keys(labels) as (keyof Filters)[]).map(key =>
                                    <label className="small" key={key}>{labels[key]}
                                        <select id={"default-" + key} className="form-select form-select-sm mt-1" value={config.filters[key]}
                                            onChange={event => configure({ filters: { ...config.filters, [key]: event.target.value } })}>
                                            {filters[key].map(option => <option key={option} value={option}>{t[option]}</option>)}
                                        </select>
                                    </label>)}
                                <button className="btn btn-sm btn-outline-secondary align-self-end"
                                    onClick={() => configure({ filters: defaults })}>{t.reset}</button>
                            </div>
                        </SettingsGroup>
                        <SettingsGroup title={t.downloads} icon="download">
                            <ConfigSwitch setting="offlineMedia" id="offline-media" label={t.offlineMedia} />
                            <DownloadStorage settings />
                        </SettingsGroup>
                        <SettingsGroup title={t.dataTools} icon="database">
                            <DataTools />
                        </SettingsGroup>
                    </div>
                    <p className="small text-body-secondary text-center mt-3 mb-0">
                        {t.musicData} <a href="https://anisongdb.com/" target="_blank" rel="noreferrer">AniSong Database</a>.
                    </p>
                </div>
            </div>
        </div>
    </div>;
}
