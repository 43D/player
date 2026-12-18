import { useMessages } from "../../services/preferences";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useDebouncedCallback } from "use-debounce";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import type { JsonSong, SeasonType } from "../../services/infra/AniSong/iAniSongApi";
import { useSongs } from "../../services/resources";
import PageHeader from "../PageHeader";
import RankedAlert from "../RankedAlert";
import RequestStatus from "../RequestStatus";
import GroupedSongs from "../card/GroupedSongs";

const seasons: SeasonType[] = ["Winter", "Spring", "Summer", "Fall"];

type Selection = SeasonType | "Year";

async function loadSeason(signal: AbortSignal, season: Selection, year: number) {
    const api = AniSongApi(signal);
    if (season !== "Year") return api.fetchSeasonSongs(season, year);
    const songs = new Map<number, JsonSong>();
    for (const part of seasons) {
        if (part !== "Winter") await new Promise(resolve => setTimeout(resolve, 500));
        signal.throwIfAborted();
        for (const song of await api.fetchSeasonSongs(part, year)) songs.set(song.annSongId, song);
    }
    return [...songs.values()];
}

export default function SeasonIndex() {
    const { year, season } = useParams();
    const [today] = useState(() => new Date());
    const selected = season?.toLowerCase() === "year" ? "Year" : seasons.find(s => s.toLowerCase() === season?.toLowerCase());
    const current = selected ?? seasons[Math.floor(today.getMonth() / 3)];
    if (!year || season !== current) return <Navigate replace to={`/season/${year ?? today.getFullYear()}/${current}`} />;
    return <SeasonPage key={year + "/" + season} year={year} season={current} />;
}

function validYear(value: string) {
    return /^\d{4}$/.test(value) && +value >= 1900 && +value <= 2100;
}

function SeasonPage({ year, season }: { year: string; season: Selection }) {
    const t = useMessages();
    const navigate = useNavigate();
    const [draft, setDraft] = useState({ year, season });
    const valid = validYear(draft.year);
    const pending = draft.year !== year || draft.season !== season;
    const title = draft.season === "Year" ? draft.year : t[draft.season] + " " + draft.year;
    const commit = useDebouncedCallback((next: typeof draft) => {
        navigate(`/season/${next.year}/${next.season}`);
    }, 450);
    function change(next: typeof draft) {
        setDraft(next);
        commit.cancel();
        if (validYear(next.year) && (next.year !== year || next.season !== season)) commit(next);
    }
    function adjacent(delta: number) {
        if (draft.season === "Year") return { ...draft, year: String(+draft.year + delta) };
        const index = seasons.indexOf(draft.season) + delta;
        return { season: seasons[(index + 4) % 4], year: String(+draft.year + Math.floor(index / 4)) };
    }
    const query = useSongs(validYear(year) && !pending ? season + " " + year : null,
        signal => loadSeason(signal, season, Number(year)));
    return <>
        <PageHeader title={valid ? title : t.invalidYear} share shareDisabled={!valid || pending}>
            <select className="form-select form-select-sm w-auto" id="inputSeason" aria-label={t.season} value={draft.season}
                onChange={event => change({ ...draft, season: event.target.value as Selection })}>
                <option value="Year">{t.fullYear}</option>
                {seasons.map(value => <option key={value} value={value}>{t[value]}</option>)}
            </select>
            <input type="number" className="form-control form-control-sm" id="inputYear" min="1900" max="2100" aria-label={t.Year}
                value={draft.year} onChange={event => change({ ...draft, year: event.target.value })} />
            {[-1, 1].map(delta => <button key={delta} className="btn btn-sm btn-outline-secondary"
                aria-label={delta < 0 ? t.prevSeason : t.nextSeason} disabled={!valid || !validYear(adjacent(delta).year)}
                onClick={() => change(adjacent(delta))}>
                <i className={delta < 0 ? "bi bi-chevron-left" : "bi bi-chevron-right"} />
            </button>)}
        </PageHeader>
        <RankedAlert />
        {!valid && <p role="alert">{t.seasonYear}</p>}
        {!pending && <RequestStatus query={query} />}
        {!pending && query.data && <GroupedSongs songList={query.data} context="season" title={title} />}
    </>;
}
