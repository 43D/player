import { catalogText } from "../../i18n";
import { useMessages } from "../../services/preferences";
import { Link } from "react-router-dom";
import AnnApi from "../../services/infra/Ann/AnnApi";
import type { AnimeAnnDataType } from "../../services/infra/Ann/iAnnApi";
import type { JikanAnimeDataType } from "../../services/infra/Jikan/iJikanApi";
import { useResource } from "../../services/resources";


type Props = {
    id: number;
    ann?: AnimeAnnDataType;
    anime?: JikanAnimeDataType["data"];
    cover?: string;
};

export default function AnimeInformation({ id, ann, anime, cover }: Props) {
    const t = useMessages();
    const related = ann?.related;
    const ids = related ? [...new Set([...related.prev, ...related.next].map(item => Number(item.id))
        .filter(item => Number.isSafeInteger(item) && item > 0))] : [];
    const names = useResource(ids.length ? ids.join(",") : null, signal => AnnApi(signal).getRelatedTitles(ids));
    const title = anime?.title || ann?.mainName || ann?.name;
    const rows = [
        [t.title, title], [t.englishTitle, anime?.titleEnglish], [t.Type, catalogText(anime?.type || ann?.type, t)],
        [t.episodes, anime?.episodes || ann?.episodes], [t.Duration, anime?.duration],
        [t.status, catalogText(anime?.status, t)], [t.vintage, anime?.aired?.string || ann?.vintage],
        [t.studios, ann?.studios.join(", ")], [t.annScore, ann?.score],
        [t.annVotes, ann?.scoreReviewer], [t.malScore, anime?.score], [t.malVotes, anime?.scoredBy],
    ];
    return <div className="row g-4 pb-4">
        {cover && <div className="col-12 col-md-4 col-xl-3 text-center">
            <img className="img-fluid rounded" src={cover} alt={title || t.cover} />
        </div>}
        <div className="col">
            {related && (["prev", "next"] as const).map(direction =>
                related[direction].length > 0 && <section className="mb-3" key={direction}>
                    <h2 className="h6">{t.related} {direction === "prev" ? t.previous : t.next}</h2>
                    <div className="d-flex flex-wrap gap-2">
                        {related[direction].filter(item => ids.includes(Number(item.id))).map(item => {
                            const entry = names.data?.get(item.id);
                            const key = item.id + item.type;
                            const style = "btn btn-sm btn-outline-secondary";
                            if (entry?.manga) return <a key={key} className={style} target="_blank" rel="noreferrer"
                                href={"https://www.animenewsnetwork.com/encyclopedia/manga.php?id=" + item.id}>
                                {entry.name} ({t.manga} · {catalogText(item.type, t)}) ↗
                            </a>;
                            return <Link key={key} className={style} to={"/anime/" + item.id}>
                                {entry?.name || t.Anime + " #" + item.id} ({catalogText(item.type, t)})
                            </Link>;
                        })}
                    </div>
                </section>)}
            <h2 className="h5">{t.information}</h2>
            <table className="table table-sm table-anime">
                <tbody>
                    {rows.map(([label, value]) => value !== undefined && value !== null && value !== "" &&
                        <tr key={label}><th>{label}</th><td>{value}</td></tr>)}
                    <tr><th>Anime News Network</th><td>
                        <a href={"https://www.animenewsnetwork.com/encyclopedia/anime.php?id=" + id} target="_blank" rel="noreferrer">{id}</a>
                    </td></tr>
                    {anime?.url && <tr><th>MyAnimeList</th><td><a href={anime.url} target="_blank" rel="noreferrer">{anime.malId}</a></td></tr>}
                    {!!ann?.links.length && <tr><th>{t.links}</th><td>
                        {ann.links.filter(item => /^https?:\/\//i.test(item.url)).map(item =>
                            <a className="me-2" key={item.url} href={item.url} target="_blank" rel="noreferrer">{item.name || item.url}</a>)}
                    </td></tr>}
                </tbody>
            </table>
            {ann?.synopsis && <><h2 className="h6">{t.synopsis}</h2><p>{ann.synopsis}</p></>}
        </div>
    </div>;
}
