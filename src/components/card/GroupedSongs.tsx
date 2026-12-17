import { useState } from "react";
import { Link } from "react-router-dom";
import SongCardList, { type SongListProps } from "./SongCardList";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";

type Group = "All" | "Song Name" | "Anime Name" | "Type" | "Artist Name";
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

export default function GroupedSongs({ songList, remove, context }: SongListProps & { context?: "anime" | "season" }) {
    const [group, setGroup] = useState<Group>(context === "season" ? "Anime Name" : "All");
    if (!songList.length) return <p className="text-body-secondary py-3">No songs found.</p>;
    const options: Group[] = ["All", "Song Name", context === "anime" ? "Type" : "Anime Name", "Artist Name"];
    return <>
        <div className="d-flex gap-1 flex-wrap mb-3" aria-label="Group by" role="group">
            {options.map(label => <button key={label} className="btn btn-sm btn-outline-secondary"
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
