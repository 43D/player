import { songTypeText, type Messages } from "../../i18n";
import { usePageFilter, useMessages } from "../../services/preferences";
import { filters, type Filters } from "../../services/settings";
import { Link } from "react-router-dom";
import SongCardList, { type SongListProps } from "./SongCardList";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";

type Page = "anime" | "season" | "search" | "artist" | "playlist";
type Group = Filters[Page];
type Bucket = { label: string; url?: string; songs: JsonSong[] };

function grouped(songs: JsonSong[], by: Group, t: Messages) {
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
            const type = song.songType?.split(" ")[0];
            label = type ? songTypeText(type, t) : t.other;
        } else if (by === "Song Name") {
            label = song.songName.charAt(0).toUpperCase();
        }
        const key = by === "Anime Name" ? String(song.annId) : label;
        if (!groups.has(key)) groups.set(key, { label, url, songs: [] });
        groups.get(key)!.songs.push(song);
    }
    return [...groups.entries()].sort(([, a], [, b]) => a.label.localeCompare(b.label, t.locale));
}

export default function GroupedSongs({ songList, remove, context }: SongListProps & { context: Page }) {
    const t = useMessages();
    const [group, setGroup] = usePageFilter(context);
    if (!songList.length) return <p className="text-body-secondary py-3">{t.noSongs}</p>;
    return <>
        <div className="filter-row mb-3" aria-label={t.groupBy} role="group">
            <span>{t.groupBy}</span>
            {filters[context].map(label => <button key={label} className="filter-chip"
                aria-pressed={group === label} onClick={() => setGroup(label)}>{t[label]}</button>)}
        </div>
        {grouped(songList, group, t).map(([key, bucket]) => <div key={key} className="mb-3">
            {bucket.label && <h3 className="h6">{bucket.url
                ? <Link to={bucket.url} className="link-body-emphasis">{bucket.label}</Link>
                : bucket.label}</h3>}
            <SongCardList songList={bucket.songs} remove={remove} />
        </div>)}
    </>;
}
