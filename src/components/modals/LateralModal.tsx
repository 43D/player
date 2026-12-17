import { useMessages } from "../../services/preferences";
import { MenuLinks } from "../../template/TopBarTemplate";

export default function LateralModal() {
    const t = useMessages();
    return <div className="modal" id="lateral-modal" tabIndex={-1} aria-label={t.navigation}>
        <div className="modal-dialog m-0 h-100" style={{ maxWidth: 275 }}>
            <div className="modal-content p-3 h-100">
                <div className="d-flex align-items-center mb-3">
                    <strong className="me-auto">Anime Song Player</strong>
                    <button className="btn-close" data-bs-dismiss="modal" aria-label={t.close} />
                </div>
                <div className="navbar-nav gap-2"><MenuLinks mobile /></div>
            </div>
        </div>
    </div>;
}
