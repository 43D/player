import { usePageFilter } from "../../services/preferences";
import { filters, type Filters } from "../../services/settings";
import { Link } from "react-router-dom";
import SongCardList, { type SongListProps } from "./SongCardList";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";

type Page = "anime" | "season" | "search" | "artist" | "playlist";
type Group = Filters[Page];
type Bucket = { label: string; url?: string; songs: JsonSong[] };

function grouped(songs: JsonSong[], by: Group) {
    const groups = new Map<string, Bucket>();
    for (const song of songs) {
        let label = "";
        let url: string | undefined;
        if (by === "Anime Name") {
            label = song.animeENName || song.animeJPName;
            url = "/anime/" + song.annId;
        } else if (by === "Artist Name") {
            label = song.songArtist;
            if (song.artists[0]) url = "/artist/" + song.artists[0].id;
        } else if (by === "Type") {
            label = song.songType?.split(" ")[0] || "Other";
        } else if (by === "Song Name") {
            label = song.songName.charAt(0).toUpperCase();
        }
        const key = by === "Anime Name" ? String(song.annId) : label;
        if (!groups.has(key)) groups.set(key, { label, url, songs: [] });
        groups.get(key)!.songs.push(song);
    }
    return [...groups.entries()].sort(([, a], [, b]) => a.label.localeCompare(b.label));
}

export default function GroupedSongs({ songList, remove, context }: SongListProps & { context: Page }) {
    const [group, setGroup] = usePageFilter(context);
    if (!songList.length) return <p className="text-body-secondary py-3">No songs found.</p>;
    return <>
        <div className="filter-row mb-3" aria-label="Group by" role="group">
            <span>Group by</span>
            {filters[context].map(label => <button key={label} className="filter-chip"
                aria-pressed={group === label} onClick={() => setGroup(label)}>{label}</button>)}
        </div>
        {grouped(songList, group).map(([key, bucket]) => <div key={key} className="mb-3">
            {bucket.label && <h3 className="h6">{bucket.url
                ? <Link to={bucket.url} className="link-body-emphasis">{bucket.label}</Link>
                : bucket.label}</h3>}
            <SongCardList songList={bucket.songs} remove={remove} />
        </div>)}
    </>;
}
