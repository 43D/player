import { useState } from "react";
import { library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import RequestStatus from "../RequestStatus";
import PageHeader from "../PageHeader";
import PlaylistCreateModal from "../modals/PlaylistCreateModal";
import PlaylistImportModal from "../modals/PlaylistImportModal";
import PlaylistCards from "./PlaylistCards";

export default function PlaylistIndex() {
    const query = useResource("playlists", library.getAllPlaylists, true);
    const [modal, setModal] = useState<"create" | "import" | null>(null);
    const close = () => setModal(null);
    return <>
        <PageHeader title="Playlists">
            <button className="btn btn-sm btn-success" onClick={() => setModal("create")}>Create Playlist</button>
            <button className="btn btn-sm btn-outline-secondary" disabled={!query.data} onClick={() => setModal("import")}>Import Playlist</button>
        </PageHeader>
        <RequestStatus query={query} />
        {query.data && <PlaylistCards playlists={query.data} />}
        {modal === "create" && <PlaylistCreateModal close={close} />}
        {modal === "import" && <PlaylistImportModal playlists={query.data ?? []} close={close} />}
    </>;
}
