import { useMessages } from "../../services/preferences";

export default function KeysModal() {
    const t = useMessages();
    const shortcuts = [
        [t.space, t.playPause], ["M", t.toggleMute],
        ["↑ / ↓", t.adjustVolume], ["← / →", t.seekSeconds],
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
                    <div className="row g-3">
                        {shortcuts.map(([key, label]) => <div key={key} className="col-12 col-md-6">
                            <kbd className="me-2">{key}</kbd>{label}
                        </div>)}
                    </div>
                    <p className="small text-body-secondary mt-3 mb-0">{t.shortcutsHint}</p>
                </div>
            </div>
        </div>
    </div>;
}
