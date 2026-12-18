import { useConfig, useMessages } from "../../services/preferences";
import { useState } from "react";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import { useSongs } from "../../services/resources";
import SongCardList from "../card/SongCardList";
import RequestStatus from "../RequestStatus";

export default function FeedDiscovery() {
    const t = useMessages();
    const { discoveryCount } = useConfig();
    const [expanded, setExpanded] = useState(false);
    const query = useSongs("discovery", signal => AniSongApi(signal).fetchRandomAnime());
    return <section className="feed-component mb-4">
        <header className="d-flex align-items-center flex-wrap gap-2 mb-3">
            <h2 className="h4 m-0 me-auto">{t.discovery}</h2>
            <button className="btn btn-sm btn-outline-secondary" disabled={query.loading}
                onClick={() => { setExpanded(false); query.retry(); }}>{t.refresh}</button>
            {query.data && query.data.length > discoveryCount && <button className="btn btn-sm btn-outline-secondary"
                aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? t.less : t.more}</button>}
        </header>
        <RequestStatus query={query} />
        {query.data?.length === 0 && <p>{t.noDiscovery} <button className="btn btn-sm btn-outline-secondary" onClick={query.retry}>{t.retry}</button></p>}
        {query.data && <SongCardList songList={expanded ? query.data : query.data.slice(0, discoveryCount)} />}
    </section>;
}
