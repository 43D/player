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
    const [order, setOrder] = useState("default");
    const [importing, setImporting] = useState(false);
    return <>
        <PageHeader title={t.playlists}>
            <CreatePlaylistButton />
            <button className="btn btn-sm btn-outline-secondary" disabled={!query.data} onClick={() => setImporting(true)}>{t.importPlaylist}</button>
        </PageHeader>
        <RequestStatus query={query} />
        {!!query.data?.length && <div className="filter-row mb-3">
            <span>{t.sortBy}</span>
            {(["default", "name", "songs", "plays", "createdAt"] as const).map(key =>
                <button className="filter-chip" key={key} aria-pressed={order === key}
                    onClick={() => setOrder(key)}>{key === "default" ? t.All : t[key]}</button>)}
        </div>}
        {query.data && <PlaylistCards playlists={query.data.toSorted((a, b) => {
            if (order === "name") return a.title.localeCompare(b.title, t.locale);
            if (order === "songs") return b.songsCollections.length - a.songsCollections.length;
            if (order === "plays") return b.listenedCount - a.listenedCount;
            if (order === "createdAt") return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
            return 0;
        })} />}
        {importing && <PlaylistImportModal playlists={query.data ?? []} close={() => setImporting(false)} />}
    </>;
}
