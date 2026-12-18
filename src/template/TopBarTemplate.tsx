import { useMessages } from "../services/preferences";
import { Link, NavLink } from "react-router-dom";
import Modal from "bootstrap/js/dist/modal";
import { SearchForm } from "../components/modals/SearchModal";

export function MenuLinks({ mobile = false }: { mobile?: boolean }) {
    const t = useMessages();
    return <>
        {[
            ["/", "house-door", t.home],
            ["/playlist", "music-note-list", t.playlists],
            ["/favorites", "heart", t.favorite],
            ["/offline", "download", t.downloads],
            ["/season", "calendar", t.season],
            ["/recap", "bar-chart-line", t.recap],
            ["/about", "info-circle", t.about],
        ].map(([url, icon, title]) =>
            <NavLink key={url} className="nav-link px-2" to={url} aria-label={title} title={title}
                onClick={mobile ? () => Modal.getInstance(document.getElementById("lateral-modal")!)?.hide() : undefined}>
                <i aria-hidden="true" className={"bi bi-" + icon + " me-1"} /><span>{title}</span>
            </NavLink>)}
    </>;
}

export default function TopBarTemplate() {
    const t = useMessages();
    return <nav className="navbar sticky-top bg-body-tertiary border-bottom px-3 py-1 gap-2 flex-nowrap">
        <button className="nav-link d-md-none" data-bs-toggle="modal" data-bs-target="#lateral-modal" aria-label={t.openMenu}><i className="bi bi-list" /></button>
        <Link to="/" className="me-auto me-md-0"><img src={import.meta.env.BASE_URL + "logo.png"} width="32" height="32" alt="Anime Song Player" /></Link>
        <div className="navbar-nav d-none d-md-flex flex-row me-auto"><MenuLinks /></div>
        <NavLink className="nav-link d-md-none px-2" to="/favorites" aria-label={t.favorite}><i aria-hidden="true" className="bi bi-heart" /></NavLink>
        <NavLink className="nav-link d-md-none px-2" to="/offline" aria-label={t.downloads}><i aria-hidden="true" className="bi bi-download" /></NavLink>
        <SearchForm />
        <button className="nav-link d-md-none px-2" data-bs-toggle="modal" data-bs-target="#search-modal" aria-label={t.openSearch}><i className="bi bi-search" /></button>
        <button className="nav-link px-2" data-bs-toggle="modal" data-bs-target="#keyboardModal" aria-label={t.shortcuts}><i className="bi bi-keyboard" /></button>
        <button className="nav-link px-2" data-bs-toggle="modal" data-bs-target="#configsModal" aria-label={t.settings}><i className="bi bi-gear" /></button>
    </nav>;
}
