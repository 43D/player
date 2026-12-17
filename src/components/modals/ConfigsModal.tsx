import { useEffect, useState } from "react";
import { db } from "../../services/database/useDexieDB";
import { configure, useConfig } from "../../services/preferences";
import { player } from "../../services/player";
import { accents, defaults, filters, type Filters, type ConfigData } from "../../services/settings";

const labels: Record<keyof Filters, string> = {
    anime: "Anime", artist: "Artist", role: "Artist role", playlist: "Playlist",
    search: "Search", season: "Season", recap: "Recap order",
};

interface InstallPrompt extends Event {
    prompt: () => Promise<void>;
}

export default function ConfigsModal() {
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
        if (!confirm("Delete all current ASP playlists, queue, settings and playback data on this device? This cannot be undone.")) return;
        player.pause();
        try {
            await db.delete();
            for (const key of ["config", "configs", "bottomMenuHeight"]) localStorage.removeItem(key);
            location.reload();
        } catch {
            alert("Could not clear player data. Close other tabs and retry.");
        }
    }

    return <div className="modal fade" id="configsModal" tabIndex={-1} aria-labelledby="settings-title">
        <div className="modal-dialog modal-dialog-scrollable">
            <div className="modal-content">
                <div className="modal-header">
                    <h2 className="modal-title fs-5" id="settings-title">Settings</h2>
                    <button className="btn-close" data-bs-dismiss="modal" aria-label="Close" />
                </div>
                <div className="modal-body">
                    {install && <button className="btn btn-sm btn-accent mb-3" onClick={() => {
                        void install.prompt();
                        setInstall(undefined);
                    }}>Install Anime Song Player</button>}
                    <label className="w-100 mb-3">Theme
                        <select className="form-select" value={config.theme} onChange={e => configure({ theme: e.target.value as ConfigData["theme"] })}>
                            <option value="dark">Dark</option>
                            <option value="light">Light</option>
                            <option value="system">System</option>
                        </select>
                    </label>
                    <fieldset className="mb-3">
                        <legend className="fs-6 mb-2">Accent color</legend>
                        <div className="accent-options">
                            {accents.map(color => <button key={color} className="accent-choice" data-accent={color}
                                aria-label={color} title={color} aria-pressed={color === config.accent}
                                onClick={() => configure({ accent: color })}>
                                {color === config.accent && <i className="bi bi-check-lg" aria-hidden="true" />}
                            </button>)}
                            <span className="small text-body-secondary">{config.accent}</span>
                        </div>
                    </fieldset>
                    {([
                        ["disableDiscovery", "disabled-discovery", "Disable Discovery on the homepage"],
                        ["disableTitles", "disabled-titles", "Hide page titles"],
                        ["autoplay", "autoplay", "Autoplay when opening ASP"],
                    ] as const).map(([key, id, title]) =>
                        <label className="form-check form-switch" key={key}>
                            <input className="form-check-input" type="checkbox" role="switch" id={"switch-" + id} checked={config[key]} onChange={e => configure({ [key]: e.target.checked })} />
                            {title}
                        </label>)}
                    <hr />
                    <div className="d-flex align-items-center justify-content-between mb-2">
                        <h3 className="h6 mb-0">Default filters</h3>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => configure({ filters: defaults })}>Reset filters</button>
                    </div>
                    <div className="row g-2">
                        {(Object.keys(labels) as (keyof Filters)[]).map(key =>
                            <label className="col-6 small" key={key}>{labels[key]}
                                <select id={"default-" + key} className="form-select form-select-sm mt-1" value={config.filters[key]}
                                    onChange={event => configure({ filters: { ...config.filters, [key]: event.target.value } })}>
                                    {filters[key].map(option => <option key={option}>{option}</option>)}
                                </select>
                            </label>)}
                    </div>
                    <hr />
                    <p className="small">Music data provided by <a href="https://anisongdb.com/" target="_blank" rel="noreferrer">AniSong Database</a>.</p>
                    <button className="btn btn-sm btn-outline-danger" onClick={clear}>Clean Data</button>
                </div>
            </div>
        </div>
    </div>;
}
