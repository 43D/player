import { useMessages } from "../../services/preferences";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { player } from "../../services/player";
import { recapRange, topTen } from "../../services/recap";
import { useRecap } from "../../services/useRecap";
import RequestStatus from "../RequestStatus";
import DownloadAudio from "../card/DownloadAudio";

export default function FeedRecap() {
    const t = useMessages();
    const [year, setYear] = useState(() => new Date().getFullYear());
    useEffect(() => {
        const update = () => setYear(new Date().getFullYear());
        const timer = window.setInterval(update, 60_000);
        document.addEventListener("visibilitychange", update);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", update);
        };
    }, []);
    const query = useRecap(recapRange("Year", year));
    const rows = topTen(query.data?.rows ?? [], t.locale);

    return <section aria-labelledby="home-recap">
        <header className="d-flex flex-wrap gap-2 align-items-center justify-content-between mb-3">
            <h2 className="h4 m-0" id="home-recap">{t.topTen(year)}</h2>
            <Link className="btn btn-sm btn-outline-secondary" to="/recap">{t.openRecap}</Link>
        </header>
        <RequestStatus query={query} />
        {query.data && (rows.length ? <ol className="home-ranking list-unstyled mb-0">
            {rows.map(({ song, count, anime }, index) => <li key={song.annSongId}>
                <span className="rank-number" aria-hidden="true">{index + 1}</span>
                <button type="button" className="btn btn-sm" aria-label={t.play + " " + song.songName}
                    onClick={() => player.playCollection([song.annSongId])}>
                    <i className="bi bi-play-fill" aria-hidden="true" />
                </button>
                <div className="flex-grow-1 text-truncate">
                    <span title={song.songName}>{song.songName}</span>
                    <small className="d-block text-body-secondary text-truncate">
                        {song.songArtist}{song.songArtist && anime && " · "}
                        <Link className="link-body-emphasis" to={"/anime/" + song.annId}>{anime}</Link>
                    </small>
                </div>
                <small className="text-nowrap">{t.playCount(count)}</small>
                <DownloadAudio song={song} />
            </li>)}
        </ol> : <p className="text-body-secondary mb-0">
            {query.data.plays ? t.noYearTracks : t.startRecap}
        </p>)}
    </section>;
}
