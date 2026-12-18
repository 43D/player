import { useMessages } from "../../services/preferences";
import JikanApi from "../../services/infra/Jikan/JikanApi";
import { useResource } from "../../services/resources";
import RequestStatus from "../RequestStatus";

const statuses = ["inProgress", "completed", "onHold", "dropped", "planned", "total"] as const;

export default function AnimeExtras({ id, gallery }: { id?: number; gallery: boolean }) {
    const t = useMessages();
    const pictures = useResource(gallery && id ? id : null, signal => JikanApi(signal).getAnimePictures(id!));
    const stats = useResource(!gallery && id ? id : null, signal => JikanApi(signal).getAnimeStatistics(id!));
    if (!id) return <p>{t.noMal}</p>;
    if (gallery) return <>
        <RequestStatus query={pictures} />
        {pictures.data && (!pictures.data.data?.length ? <p>{t.noInfo}</p> :
            <div className="row row-cols-2 row-cols-sm-3 row-cols-lg-5 g-3">
                {pictures.data.data.filter(p => p.imageUrl?.startsWith("https://")).map((picture, index) =>
                    <a key={picture.imageUrl} href={picture.imageUrl} target="_blank" rel="noreferrer">
                        <img className="img-fluid rounded" loading="lazy" alt={t.gallery + " " + (index + 1)}
                            src={picture.thumbnailUrl || picture.imageUrl} />
                    </a>)}
            </div>)}
    </>;
    const data = stats.data?.data;
    if (!data?.status) return stats.data ? <p>{t.noInfo}</p> : <RequestStatus query={stats} />;
    return <div className="row g-4">
        <section className="col-md-5">
            <h2 className="h5">{t.status} · MyAnimeList</h2>
            <dl>{statuses.map(key => <div className="d-flex justify-content-between" key={key}>
                <dt>{t[key]}</dt><dd>{data.status[key]?.toLocaleString(t.locale)}</dd>
            </div>)}</dl>
        </section>
        <section className="col-md-7">
            <h2 className="h5">{t.votes} · MyAnimeList</h2>
            {data.scores?.map(row => <div className="d-flex gap-2 align-items-center mb-2" key={row.score}>
                <strong>{row.score}</strong>
                <progress className="flex-grow-1" aria-label={String(row.score)} value={row.percentage} max={100} />
                <span>{row.votes.toLocaleString(t.locale)} ({row.percentage.toLocaleString(t.locale)}%)</span>
            </div>)}
        </section>
    </div>;
}
