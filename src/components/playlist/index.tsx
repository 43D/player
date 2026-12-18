import { Link } from "react-router-dom";
import { useMessages } from "../../services/preferences";
import { useState } from "react";
import { library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import RequestStatus from "../RequestStatus";
import PageHeader from "../PageHeader";
import CreatePlaylistButton from "./CreatePlaylistButton";
import PlaylistImportModal from "../modals/PlaylistImportModal";
import PlaylistCards from "./PlaylistCards";

export default function PlaylistIndex() {
    const t = useMessages();
    const query = useResource("playlists", library.getAllPlaylists, true);
    const [category, setCategory] = useState("");
    const categories = [...new Set(query.data?.map(list => list.category).filter(Boolean))];
    const [order, setOrder] = useState("default");
    const [importing, setImporting] = useState(false);
    return <>
        <PageHeader title={t.playlists}>
            <Link className="btn btn-sm btn-outline-secondary" to="/favorites"><i aria-hidden="true" className="bi bi-heart me-1" />{t.favorite}</Link>
            <Link className="btn btn-sm btn-outline-secondary" to="/offline"><i aria-hidden="true" className="bi bi-download me-1" />{t.downloads}</Link>
            <CreatePlaylistButton />
            <button className="btn btn-sm btn-outline-secondary" disabled={!query.data} onClick={() => setImporting(true)}>{t.importPlaylist}</button>
        </PageHeader>
        <RequestStatus query={query} />
        {!!query.data?.length && <div className="filter-row mb-3">
            <span>{t.sortBy}</span>
            {(["default", "name", "songs", "plays", "createdAt"] as const).map(key =>
                <button className="filter-chip" key={key} aria-pressed={order === key}
                    onClick={() => setOrder(key)}>{key === "default" ? t.manualOrder : t[key]}</button>)}
            {!!categories.length && <select className="form-select form-select-sm w-auto" aria-label={t.category}
                value={category} onChange={e => setCategory(e.target.value)}>
                <option value="">{t.All}</option>
                {categories.map(key => <option key={key}>{key}</option>)}
            </select>}
        </div>}
        {query.data && <PlaylistCards manual={order === "default" && !category} playlists={query.data.filter(list =>
            !category || list.category === category).toSorted((a, b) => {
            if (order === "name") return a.title.localeCompare(b.title, t.locale);
            if (order === "songs") return b.songsCollections.length - a.songsCollections.length;
            if (order === "plays") return b.listenedCount - a.listenedCount;
            if (order === "createdAt") return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
            return (a.order ?? Infinity) - (b.order ?? Infinity);
        })} />}
        {importing && <PlaylistImportModal playlists={query.data ?? []} close={() => setImporting(false)} />}
    </>;
}
