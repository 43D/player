import { useState } from "react";
import { Link } from "react-router-dom";
import { player } from "../../services/player";
import { recapRange, topTen } from "../../services/recap";
import { useRecap } from "../../services/useRecap";
import RequestStatus from "../RequestStatus";

export default function FeedRecap() {
    const [year] = useState(() => new Date().getFullYear());
    const query = useRecap(recapRange("Year", year));
    const rows = topTen(query.data?.rows ?? []);

    return <section className="mt-4" aria-labelledby="home-recap">
        <header className="d-flex flex-wrap gap-2 align-items-center justify-content-between mb-3">
            <h2 className="h4 m-0" id="home-recap">Top 10 · {year}</h2>
            <Link className="btn btn-sm btn-outline-secondary" to="/recap">Open Recap</Link>
        </header>
        <RequestStatus query={query} />
        {query.data && (rows.length ? <ol className="home-ranking list-unstyled mb-0">
            {rows.map(({ song, count, anime }, index) => <li key={song.annSongId}>
                <span className="rank-number" aria-hidden="true">{index + 1}</span>
                <button type="button" className="btn btn-sm" aria-label={"Play " + song.songName}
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
                <small className="text-nowrap">{count} {count === 1 ? "play" : "plays"}</small>
            </li>)}
        </ol> : <p className="text-body-secondary mb-0">
            {query.data.plays ? "No tracks available for this year." : "Play a song to start your yearly recap."}
        </p>)}
    </section>;
}
