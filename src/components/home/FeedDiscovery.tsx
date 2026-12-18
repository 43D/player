import { discoveryLimit, recommend } from "../../services/recommendations";
import { db } from "../../services/database/useDexieDB";
import { useRecap } from "../../services/useRecap";
import { recapRange } from "../../services/recap";
import { matches, type Criteria } from "../../services/filters";
import SongFilters from "../card/SongFilters";
import { configure, useConfig, useMessages } from "../../services/preferences";
import { useMemo, useState } from "react";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import { useResource, useSongs } from "../../services/resources";
import SongCardList from "../card/SongCardList";
import RequestStatus from "../RequestStatus";

export default function FeedDiscovery() {
    const t = useMessages();
    const { discoveryCount, hidePlayed, personalize } = useConfig();
    const [criteria, update] = useState<Criteria>({});
    const history = useRecap(hidePlayed || personalize ? recapRange("Lifetime", 0) : undefined);
    const catalog = useResource(personalize ? "local" : null, () => db.songs.toArray(), true);
    const [expanded, setExpanded] = useState(false);
    const [manualRefresh, setManualRefresh] = useState(false);
    const fullBatch = !personalize || manualRefresh;
    const waiting = catalog.loading || history.loading;
    // Fill the local selection once. New plays and filter edits must not trigger more requests.
    const query = useSongs(fullBatch ? "discovery" : waiting ? null : "personalized", async signal => {
        const played = hidePlayed ? history.data?.rows.length ?? 0 : 0;
        const available = fullBatch ? 0 : Math.max(0, (catalog.data?.length ?? 0) - played);
        if (available >= discoveryLimit) return [];
        return AniSongApi(signal).fetchRandomAnime(discoveryLimit - available);
    });
    const ranked = useMemo(() => {
        const candidates = new Map((query.data ?? []).map(song => [song.annSongId, song]));
        for (const song of catalog.data ?? []) candidates.set(song.annSongId, song);
        return recommend([...candidates.values()], history.data?.rows ?? [], hidePlayed, personalize);
    }, [catalog.data, query.data, history.data, hidePlayed, personalize]);
    const songs = ranked.filter(song => matches(song, criteria));
    function refresh() {
        setExpanded(false);
        setManualRefresh(true);
        query.retry();
    }
    return <section className="feed-component">
        <header className="d-flex align-items-center flex-wrap gap-2 mb-3">
            <h2 className="h4 m-0 me-auto">{t.discovery}</h2>
            <button className="btn btn-sm btn-outline-secondary" disabled={waiting || query.loading}
                onClick={refresh}>{t.refresh}</button>
            {songs.length > discoveryCount && <button className="btn btn-sm btn-outline-secondary"
                aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? t.less : t.more}</button>}
        </header>
        <div className="d-flex flex-wrap gap-3 small mb-2">
            <label><input type="checkbox" className="form-check-input me-1" checked={personalize}
                onChange={event => configure({ personalize: event.target.checked })} />{t.personalize}</label>
            <label><input type="checkbox" className="form-check-input me-1" checked={hidePlayed}
                onChange={event => configure({ hidePlayed: event.target.checked })} />{t.hidePlayed}</label>
        </div>
        {personalize && <p className="small text-body-secondary">{t.recommendHint(discoveryLimit)}</p>}
        <SongFilters songs={ranked} search={false} criteria={criteria} update={update} total={songs.length} />
        <RequestStatus query={catalog.loading ? catalog : history.loading ? history : query} />
        {!waiting && !query.loading && !query.error && songs.length === 0 && <p>{t.noDiscovery} <button className="btn btn-sm btn-outline-secondary" onClick={refresh}>{t.retry}</button></p>}
        {!!songs.length && <SongCardList songList={expanded ? songs : songs.slice(0, discoveryCount)} />}
    </section>;
}
