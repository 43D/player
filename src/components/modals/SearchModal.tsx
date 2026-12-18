import { useState } from "react";
import { useDebounce } from "use-debounce";
import { useResource } from "../../services/resources";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import { configure, useConfig } from "../../services/preferences";
import { useMessages } from "../../services/preferences";
import Modal from "bootstrap/js/dist/modal";
import { Link, useMatch, useNavigate } from "react-router-dom";

export function SearchForm({ mobile = false }: { mobile?: boolean }) {
    const t = useMessages();
    const navigate = useNavigate();
    const { searches, savedQueries } = useConfig();
    const [typed, setTyped] = useState("");
    const [debounced] = useDebounce(typed.trim(), 450);
    const term = debounced.length >= 3 && debounced === typed.trim() ? debounced : "";
    const suggestions = useResource(term || null, signal => AniSongApi(signal).fetchAllSong(term));
    const choices = new Set(searches);
    for (const song of suggestions.data?.slice(0, 30) ?? []) {
        for (const text of [song.animeENName, song.animeJPName, song.songName, song.songArtist, song.songComposer]) {
            if (text?.toLowerCase().includes(term.toLowerCase())) choices.add(text);
        }
        if (choices.size >= searches.length + 8) break;
    }
    const list = mobile ? "mobile-suggestions" : "desktop-suggestions";
    const value = useMatch("/search/:parse")?.params.parse ?? "";
    return <form className={mobile ? "d-flex gap-2" : "d-none d-md-flex"} role="search" onSubmit={event => {
        event.preventDefault();
        const search = String(new FormData(event.currentTarget).get("term") || "").trim();
        if (!search) return;
        setTyped("");
        configure({ searches: [search, ...searches.filter(text => text !== search)].slice(0, 10) });
        if (mobile) Modal.getInstance(document.getElementById("search-modal")!)?.hide();
        navigate("/search/" + encodeURIComponent(search));
    }}>
        <datalist id={list}>{[...choices].map(text => <option key={text} value={text} />)}</datalist>
        <input list={list} autoComplete="off" onChange={e => setTyped(e.target.value)} key={value} name="term" type="search" className="form-control form-control-sm" required
            id={mobile ? "mobile-search" : "search-value"} defaultValue={value} placeholder={t.search} aria-label={t.search} />
        {!!savedQueries.length && <Link className="btn btn-sm text-body" to="/search" aria-label={t.savedQueries}
            onClick={() => mobile && Modal.getInstance(document.getElementById("search-modal")!)?.hide()}>
            <i className="bi bi-star-fill" /></Link>}
        {mobile && <button className="btn btn-sm btn-accent">{t.search}</button>}
    </form>;
}

export default function SearchModal() {
    const t = useMessages();
    return <div className="modal" id="search-modal" tabIndex={-1} aria-label={t.search}>
        <div className="modal-dialog">
            <div className="modal-content p-3">
                <button className="btn-close ms-auto mb-2" data-bs-dismiss="modal" aria-label={t.close} />
                <SearchForm mobile />
            </div>
        </div>
    </div>;
}
