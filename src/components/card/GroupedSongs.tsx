import Windowed from "../Windowed";
import BatchTools from "./BatchTools";
import { useState } from "react";
import { choices, fields, matches, type Criteria } from "../../services/filters";
import SongFilters from "./SongFilters";
import CreatePlaylistButton from "../playlist/CreatePlaylistButton";
import { player } from "../../services/player";
import { songTypeText, type Messages } from "../../i18n";
import { usePageFilter, useMessages, useConfig } from "../../services/preferences";
import { filters, type Filters } from "../../services/settings";
import { Link, useSearchParams } from "react-router-dom";
import SongCardList, { type SongListProps } from "./SongCardList";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";

type Page = "anime" | "season" | "search" | "artist" | "playlist";
type Group = Filters[Page];
type Bucket = { label: string; url?: string; songs: JsonSong[] };

function grouped(songs: JsonSong[], by: Group, t: Messages, japanese: boolean) {
    const groups = new Map<string, Bucket>();
    for (const song of songs) {
        let label = "";
        let url: string | undefined;
        if (by === "Anime Name") {
            label = (japanese && song.animeJPName) || song.animeENName || song.animeJPName;
            url = "/anime/" + song.annId;
        } else if (by === "Artist Name") {
            label = song.songArtist;
            if (song.artists[0]) url = "/artist/" + song.artists[0].id;
        } else if (by === "Composer" || by === "Arranger") {
            const people = by === "Composer" ? song.composers : song.arrangers;
            const credit = by === "Composer" ? song.songComposer : song.songArranger;
            label = credit?.trim() || people.map(p => p.names[0]).filter(Boolean).join(", ")
                || (by === "Composer" ? t.unknownComposer : t.unknownArranger);
            if (people.length === 1) url = "/artist/" + people[0].id;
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

function TrackActions({ songs, title }: { songs: JsonSong[]; title: string }) {
    const t = useMessages();
    const ids = songs.map(song => song.annSongId);
    return <div className="d-flex gap-2 flex-wrap">
        <button className="btn btn-sm btn-outline-secondary" onClick={() => player.playCollection(ids)}>
            <i aria-hidden="true" className="bi bi-play-fill me-1" />{t.playAll}
        </button>
        <CreatePlaylistButton source={{ title, ids }} />
    </div>;
}

export default function GroupedSongs({ songList, remove, context, move, title, playlistId }: SongListProps & { context: Page; playlistId?: number; title?: string }) {
    const t = useMessages();
    const { japaneseTitles } = useConfig();
    const [localGroup, changeGroup] = usePageFilter(context);
    const [localReverse, changeReverse] = useState(false);
    const [localCriteria, changeCriteria] = useState<Criteria>({});
    const [params, write] = useSearchParams();
    const search = context === "search";
    const group = search ? filters.search.find(key => params.get("group") === key) ?? localGroup : localGroup;
    const reverse = search ? params.get("reverse") === "1" : localReverse;
    const criteria: Criteria = search ? Object.fromEntries([...fields, ...choices]
        .filter(key => params.has(key)).map(key => [key, params.get(key)])) : localCriteria;
    function apply(next: Criteria, by: Group, backwards: boolean) {
        if (!search) {
            changeCriteria(next);
            changeGroup(by);
            changeReverse(backwards);
            return;
        }
        const values = new URLSearchParams({ group: by });
        if (backwards) values.set("reverse", "1");
        for (const [key, value] of Object.entries(next)) if (value) values.set(key, value);
        write(values, { replace: true });
    }
    const [selected, change] = useState<Set<number>>();
    const selection = selected && { ids: selected, toggle(id: number) {
        const ids = new Set(selected);
        if (!ids.delete(id)) ids.add(id);
        change(ids);
    } };
    const filtered = songList.filter(song => matches(song, criteria));
    if (!songList.length) return <p className="text-body-secondary py-3">{t.noSongs}</p>;
    const groups = grouped(filtered, group, t, japaneseTitles);
    if (group !== "All") {
        const { compare } = new Intl.Collator(t.locale, { numeric: true, sensitivity: "base" });
        for (const [, bucket] of groups) bucket.songs.sort((a, b) => compare(a.songName, b.songName));
    }
    if (reverse) {
        groups.reverse();
        for (const [, bucket] of groups) bucket.songs.reverse();
    }
    return <>
        <SongFilters songs={songList} criteria={criteria} update={next => apply(next, group, reverse)} total={filtered.length} search={context === "search"} />
        {!filtered.length && <p>{t.noSongs}</p>}
        {title && filtered.length > 0 && <div className="mb-2"><TrackActions songs={groups.flatMap(([, bucket]) => bucket.songs)} title={title} /></div>}
        <BatchTools selected={selected} change={change} current={playlistId}
            ids={groups.flatMap(([, bucket]) => bucket.songs.map(song => song.annSongId))} />
        <div className="filter-row mb-3" aria-label={t.groupBy} role="group">
            <span>{t.groupBy}</span>
            {filters[context].map(label => <button key={label} className="filter-chip"
                aria-pressed={group === label} onClick={() => apply(criteria, label, false)}>{t[label]}</button>)}
            <button className="btn btn-sm btn-outline-secondary" aria-label={t.reverse} aria-pressed={reverse}
                onClick={() => apply(criteria, group, !reverse)}><i aria-hidden="true" className={reverse ? "bi bi-sort-alpha-up" : "bi bi-sort-alpha-down"} /></button>
        </div>
        {move && (group !== "All" || reverse) && <p className="small">{t.orderHint}</p>}
        <Windowed count={groups.length} height={120}>{(start, end) => groups.slice(start, end).map(([key, bucket]) => <div key={key} className="mb-3">
            {bucket.label && <div className="d-flex flex-wrap align-items-center gap-2 justify-content-between mb-2">
                <h3 className="h6 m-0">{bucket.url
                ? <Link to={bucket.url} className="link-body-emphasis">{bucket.label}</Link>
                : bucket.label}</h3>
                <TrackActions songs={bucket.songs} title={bucket.label} />
            </div>}
            <SongCardList selection={selection} move={group === "All" && !reverse ? move : undefined} songList={bucket.songs} remove={remove} />
        </div>)}</Windowed>
    </>;
}
