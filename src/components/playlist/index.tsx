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
    const [importing, setImporting] = useState(false);
    return <>
        <PageHeader title={t.playlists}>
            <CreatePlaylistButton />
            <button className="btn btn-sm btn-outline-secondary" disabled={!query.data} onClick={() => setImporting(true)}>{t.importPlaylist}</button>
        </PageHeader>
        <RequestStatus query={query} />
        {query.data && <PlaylistCards playlists={query.data} />}
        {importing && <PlaylistImportModal playlists={query.data ?? []} close={() => setImporting(false)} />}
    </>;
}
