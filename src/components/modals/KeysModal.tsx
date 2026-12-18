import { useState } from "react";
import { shortcutDefaults } from "../../services/settings";
import { useMessages, useConfig, configure } from "../../services/preferences";

export default function KeysModal() {
    const t = useMessages();
    const { shortcuts: custom } = useConfig();
    const [warning, setWarning] = useState(false);
    const shortcuts = [
        [t.space, t.playPause], ["M", t.toggleMute],
        ["↑", t.adjustVolume], ["↓", t.adjustVolume], ["←", t.seekSeconds], ["→", t.seekSeconds],
        [", / <", t.prevTrack], [". / >", t.nextTrack],
        ["V", t.toggleVideo], ["P", t.pip], ["F", t.fullscreen],
        ["Q", t.toggleQueue], ["L", t.loop], ["S", t.shuffleQueue],
        ["Z", t.copyActive], ["X", t.openAnime], ["C", t.openArtist],
        ["E", t.audioOnly], ["R", t.video480], ["T", t.video720],
    ];
    return <div className="modal fade" id="keyboardModal" tabIndex={-1} aria-labelledby="keyboard-title">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
                <div className="modal-header">
                    <h2 className="modal-title fs-5" id="keyboard-title">{t.shortcuts}</h2>
                    <button className="btn-close" data-bs-dismiss="modal" aria-label={t.close} />
                </div>
                <div className="modal-body">
                    <p className="small">{t.keyHint}</p>
                    <div className="row g-3">
                        {shortcuts.map(([key, label], index) => {
                            const action = shortcutDefaults[index];
                            return <label key={key} className="col-12 col-md-6 d-flex align-items-center gap-2">
                                <input className="form-control form-control-sm text-center" style={{ width: 86 }}
                                    aria-label={label + " · " + key} readOnly value={custom[action]?.toUpperCase() || key}
                                    onKeyDown={e => {
                                        if (e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab" || e.key === "Escape") return;
                                        e.preventDefault();
                                        const value = e.key.toLowerCase();
                                        const shortcuts = { ...custom };
                                        delete shortcuts[action];
                                        if (value !== action && value !== "backspace" && value !== "delete") {
                                            if (!/^[a-z0-9]$/.test(value) || shortcutDefaults.some(code => code === value)
                                                || Object.values(shortcuts).includes(value)) return setWarning(true);
                                            shortcuts[action] = value;
                                        }
                                        setWarning(false);
                                        configure({ shortcuts });
                                    }} />
                                {label}
                            </label>;
                        })}
                    </div>
                    {warning && <p className="text-danger" role="alert">{t.keyTaken}</p>}
                    <button className="btn btn-sm btn-outline-secondary mt-3" onClick={() => { configure({ shortcuts: {} }); setWarning(false); }}>{t.resetSettings}</button>
                    <p className="small text-body-secondary mt-3 mb-0">{t.shortcutsHint}</p>
                </div>
            </div>
        </div>
    </div>;
}
