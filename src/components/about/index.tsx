import PageHeader from "../PageHeader";

export default function AboutIndex() {
    return <>
        <PageHeader title="Anime Song Player" />
        <p>Listen to openings, endings and insert songs. Playlists and settings stay in this browser.
            Export a playlist backup to keep a copy or move it to another device.</p>
        <p>Music data from <a href="https://anisongdb.com/">AniSong Database</a>.
            Anime information from <a href="https://www.animenewsnetwork.com/">Anime News Network</a> and MyAnimeList via Jikan.</p>
        <a href="https://github.com/43D/player">Source code</a>
    </>;
}
