import Modal from "bootstrap/js/dist/modal";
import { useMatch, useNavigate } from "react-router-dom";

export function SearchForm({ mobile = false }: { mobile?: boolean }) {
    const navigate = useNavigate();
    const value = useMatch("/search/:parse")?.params.parse ?? "";
    return <form className={mobile ? "d-flex gap-2" : "d-none d-md-flex"} role="search" onSubmit={event => {
        event.preventDefault();
        const search = String(new FormData(event.currentTarget).get("term") || "").trim();
        if (!search) return;
        if (mobile) Modal.getInstance(document.getElementById("search-modal")!)?.hide();
        navigate("/search/" + encodeURIComponent(search));
    }}>
        <input key={value} name="term" type="search" className="form-control form-control-sm" required
            id={mobile ? "mobile-search" : "search-value"} defaultValue={value} placeholder="Search" aria-label="Search" />
        {mobile && <button className="btn btn-sm btn-success">Search</button>}
    </form>;
}

export default function SearchModal() {
    return <div className="modal fade" id="search-modal" tabIndex={-1} aria-label="Search">
        <div className="modal-dialog">
            <div className="modal-content p-3"><SearchForm mobile /></div>
        </div>
    </div>;
}
