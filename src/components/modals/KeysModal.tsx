const shortcuts = [
    ["Space", "Play or pause"], ["M", "Mute or restore sound"],
    ["↑ / ↓", "Adjust volume by 5%"], ["← / →", "Seek by 5 seconds"],
    [", / <", "Previous track"], [". / >", "Next track"],
    ["V", "Show or hide video"], ["P", "Picture in picture"], ["F", "Full screen"],
    ["Q", "Show or hide queue"], ["L", "Loop queue"], ["S", "Shuffle queue"],
    ["Z", "Copy active media link"], ["X", "Open anime"], ["C", "Open main artist"],
    ["E", "Audio only"], ["R", "480p video"], ["T", "720p video"],
];

export default function KeysModal() {
    return <div className="modal fade" id="keyboardModal" tabIndex={-1} aria-labelledby="keyboard-title">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
                <div className="modal-header">
                    <h2 className="modal-title fs-5" id="keyboard-title">Keyboard shortcuts</h2>
                    <button className="btn-close" data-bs-dismiss="modal" aria-label="Close" />
                </div>
                <div className="modal-body">
                    <div className="row g-3">
                        {shortcuts.map(([key, label]) => <div key={key} className="col-12 col-md-6">
                            <kbd className="me-2">{key}</kbd>{label}
                        </div>)}
                    </div>
                    <p className="small text-body-secondary mt-3 mb-0">Quality changes apply to the next track. Shortcuts are paused while typing or using a dialog.</p>
                </div>
            </div>
        </div>
    </div>;
}
