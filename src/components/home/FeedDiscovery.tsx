import { useMessages } from "../../services/preferences";
import { useState } from "react";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import { useSongs } from "../../services/resources";
import SongCardList from "../card/SongCardList";
import RequestStatus from "../RequestStatus";

const api = AniSongApi();

export default function FeedDiscovery() {
    const t = useMessages();
    const [expanded, setExpanded] = useState(false);
    const query = useSongs("discovery", api.fetchRandomAnime);
    return <section className="feed-component mb-4">
        <header className="d-flex align-items-center justify-content-between mb-3">
            <h2 className="h4 m-0">{t.discovery}</h2>
            {query.data && query.data.length > 7 && <button className="btn btn-sm btn-outline-secondary"
                aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? t.less : t.more}</button>}
        </header>
        <RequestStatus query={query} />
        {query.data?.length === 0 && <p>{t.noDiscovery} <button className="btn btn-sm btn-outline-secondary" onClick={query.retry}>{t.retry}</button></p>}
        {query.data && <SongCardList songList={expanded ? query.data : query.data.slice(0, 7)} />}
    </section>;
}
