import { useState } from "react";
import { library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import RequestStatus from "../RequestStatus";
import PageHeader from "../PageHeader";
import CreatePlaylistButton from "./CreatePlaylistButton";
import PlaylistImportModal from "../modals/PlaylistImportModal";
import PlaylistCards from "./PlaylistCards";

export default function PlaylistIndex() {
    const query = useResource("playlists", library.getAllPlaylists, true);
    const [importing, setImporting] = useState(false);
    return <>
        <PageHeader title="Playlists">
            <CreatePlaylistButton />
            <button className="btn btn-sm btn-outline-secondary" disabled={!query.data} onClick={() => setImporting(true)}>Import Playlist</button>
        </PageHeader>
        <RequestStatus query={query} />
        {query.data && <PlaylistCards playlists={query.data} />}
        {importing && <PlaylistImportModal playlists={query.data ?? []} close={() => setImporting(false)} />}
    </>;
}
