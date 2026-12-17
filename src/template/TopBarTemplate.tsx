import { Link, NavLink } from "react-router-dom";
import Modal from "bootstrap/js/dist/modal";
import { SearchForm } from "../components/modals/SearchModal";

export function MenuLinks({ mobile = false }: { mobile?: boolean }) {
    return <>
        {[
            ["/", "house-door", "Home"],
            ["/playlist", "music-note-list", "Playlist"],
            ["/season", "calendar", "Season"],
            ["/recap", "bar-chart-line", "Recap"],
            ["/about", "info-circle", "About"],
        ].map(([url, icon, title]) =>
            <NavLink key={url} className="nav-link px-2" to={url}
                onClick={mobile ? () => Modal.getInstance(document.getElementById("lateral-modal")!)?.hide() : undefined}>
                <i aria-hidden="true" className={"bi bi-" + icon + " me-1"} />{title}
            </NavLink>)}
    </>;
}

export default function TopBarTemplate() {
    return <nav className="navbar sticky-top bg-body-tertiary border-bottom px-3 py-1 gap-2 flex-nowrap">
        <button className="nav-link d-md-none" data-bs-toggle="modal" data-bs-target="#lateral-modal" aria-label="Open menu"><i className="bi bi-list" /></button>
        <Link to="/" className="me-auto me-md-0"><img src={import.meta.env.BASE_URL + "logo.png"} width="32" height="32" alt="Anime Song Player" /></Link>
        <div className="navbar-nav d-none d-md-flex flex-row me-auto"><MenuLinks /></div>
        <SearchForm />
        <button className="nav-link d-md-none px-2" data-bs-toggle="modal" data-bs-target="#search-modal" aria-label="Open search"><i className="bi bi-search" /></button>
        <button className="nav-link px-2" data-bs-toggle="modal" data-bs-target="#keyboardModal" aria-label="Keyboard shortcuts"><i className="bi bi-keyboard" /></button>
        <button className="nav-link px-2" data-bs-toggle="modal" data-bs-target="#configsModal" aria-label="Settings"><i className="bi bi-gear" /></button>
    </nav>;
}
