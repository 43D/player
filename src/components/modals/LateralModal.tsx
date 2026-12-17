import { useNavigate } from "react-router-dom";

const LateralModal = () => {
    const navigate = useNavigate();

    return (
        <div className="modal fade" id="lateral-modal" tabIndex={-1} aria-labelledby="lateral-modal-label" aria-hidden="true">
            <div className="modal-dialog m-0" style={{ maxWidth: "275px", height: "100vh" }}>
                <div className="modal-content bg-dark text-light h-100">
                    <div className="modal-body px-1">
                        <button type="submit" className="btn card-click w-100 btn-sm text-start fs-5" data-bs-dismiss="modal" onClick={() => navigate("/")}>
                            <img src={`${import.meta.env.BASE_URL}/logo.png`} width="32" height="32" alt="Anime Song Player" />
                            <span className="ms-2  fs-5">Anime Song Player</span>
                        </button>
                        <button type="submit" className="btn card-click w-100 btn-sm text-start fs-6 border-0" data-bs-dismiss="modal" onClick={() => navigate("/")}>
                            <i className="bi bi-house-door me-2" /> Home
                        </button>
                        <button type="submit" className="btn card-click w-100 btn-sm text-start fs-6 border-0" data-bs-dismiss="modal" onClick={() => navigate("/playlist")}>
                            <i className="bi bi-music-note-list me-2" /> Playlist
                        </button>
                        <button type="submit" className="btn card-click w-100 btn-sm text-start fs-6 border-0" data-bs-dismiss="modal" onClick={() => navigate("/listened")}>
                            <i className="bi bi-clock me-2" /> Recap
                        </button>
                        <button type="submit" className="btn card-click w-100 btn-sm text-start fs-6 border-0" data-bs-dismiss="modal" onClick={() => navigate("/season")}>
                            <i className="bi bi-calendar me-2" /> Season
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default LateralModal;