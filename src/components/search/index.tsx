import { useMessages, useConfig, configure } from "../../services/preferences";
import { Link, useParams, useSearchParams } from "react-router-dom";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import { useSongs } from "../../services/resources";
import PageHeader from "../PageHeader";
import RankedAlert from "../RankedAlert";
import RequestStatus from "../RequestStatus";
import GroupedSongs from "../card/GroupedSongs";


export default function SearchIndex() {
    const t = useMessages();
    const term = useParams().parse?.trim() ?? "";
    const [params] = useSearchParams();
    const { savedQueries, filters } = useConfig();
    const chosen = new URLSearchParams(params);
    if (!chosen.has("group")) chosen.set("group", filters.search);
    const path = "/search/" + encodeURIComponent(term) + "?" + chosen;
    const saved = savedQueries.includes(path);
    const query = useSongs(term || null, signal => AniSongApi(signal).fetchAllSong(term));
    return <>
        <PageHeader title={term || t.search} share={!!term} shareURL={location.href.split("#")[0] + "#" + path}>
            {term && <button className="btn btn-sm btn-outline-secondary" aria-pressed={saved}
                onClick={() => configure({ savedQueries: saved ? savedQueries.filter(url => url !== path) : [path, ...savedQueries] })}>
                <i aria-hidden="true" className={saved ? "bi bi-star-fill me-1" : "bi bi-star me-1"} />{saved ? t.forgetQuery : t.saveQuery}
            </button>}
        </PageHeader>
        {!!savedQueries.length && <details className="mb-3" open={!term}>
            <summary>{t.savedQueries} · {savedQueries.length}</summary>
            <ul>{savedQueries.map(url => <li className="text-break" key={url}>
                <Link to={url}>{[...new URLSearchParams("q=" + url.slice(8).replace("?", "&")).values()].join(" · ")}</Link>
                <button className="btn btn-sm text-danger" aria-label={t.forgetQuery} onClick={() =>
                    configure({ savedQueries: savedQueries.filter(link => link !== url) })}><i className="bi bi-trash" /></button>
            </li>)}</ul>
        </details>}
        <RankedAlert />
        {!term && <p>{t.searchHint}</p>}
        <RequestStatus query={query} />
        {query.data && <GroupedSongs key={term} context="search" title={term} songList={query.data} />}
    </>;
}
