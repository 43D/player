import { useMessages } from "../../services/preferences";
import { Link } from "react-router-dom";
import { library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import PlaylistCards from "../playlist/PlaylistCards";
import RequestStatus from "../RequestStatus";

export default function FeedPlaylist() {
    const t = useMessages();
    const query = useResource("playlists", library.getAllPlaylists, true);
    return <section>
        <header className="d-flex align-items-center justify-content-between mb-3">
            <h2 className="h4 m-0">{t.myPlaylists}</h2>
            <Link className="btn btn-sm btn-outline-secondary" to="/playlist">{t.openPlaylists}</Link>
        </header>
        <RequestStatus query={query} />
        {query.data && <PlaylistCards playlists={query.data.slice(-9).reverse()} compact />}
    </section>;
}
