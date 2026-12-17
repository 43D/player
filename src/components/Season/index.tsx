import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useDebouncedCallback } from "use-debounce";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import type { SeasonType } from "../../services/infra/AniSong/iAniSongApi";
import { useSongs } from "../../services/resources";
import PageHeader from "../PageHeader";
import RankedAlert from "../RankedAlert";
import RequestStatus from "../RequestStatus";
import GroupedSongs from "../card/GroupedSongs";

const seasons: SeasonType[] = ["Winter", "Spring", "Summer", "Fall"];
const api = AniSongApi();

export default function SeasonIndex() {
    const { year, season } = useParams();
    const [today] = useState(() => new Date());
    const selected = seasons.find(s => s.toLowerCase() === season?.toLowerCase());
    const current = selected ?? seasons[Math.floor(today.getMonth() / 3)];
    if (!year || season !== current) return <Navigate replace to={`/season/${year ?? today.getFullYear()}/${current}`} />;
    return <SeasonPage key={year + "/" + season} year={year} season={current} />;
}

function validYear(value: string) {
    return /^\d{4}$/.test(value) && +value >= 1900 && +value <= 2100;
}

function SeasonPage({ year, season }: { year: string; season: SeasonType }) {
    const navigate = useNavigate();
    const [draft, setDraft] = useState({ year, season });
    const valid = validYear(draft.year);
    const pending = draft.year !== year || draft.season !== season;
    const title = draft.season + " " + draft.year;
    const commit = useDebouncedCallback((next: typeof draft) => {
        navigate(`/season/${next.year}/${next.season}`);
    }, 450);
    function change(next: typeof draft) {
        setDraft(next);
        commit.cancel();
        if (validYear(next.year) && (next.year !== year || next.season !== season)) commit(next);
    }
    const query = useSongs(validYear(year) ? season + " " + year : null, () => api.fetchSeasonSongs(season, Number(year)));
    return <>
        <PageHeader title={valid ? title : "Invalid year"} share={valid && !pending}>
            <select className="form-select form-select-sm w-auto" id="inputSeason" aria-label="Season" value={draft.season}
                onChange={event => change({ ...draft, season: event.target.value as SeasonType })}>
                {seasons.map(value => <option key={value}>{value}</option>)}
            </select>
            <input type="number" className="form-control form-control-sm" id="inputYear" min="1900" max="2100" aria-label="Year"
                value={draft.year} onChange={event => change({ ...draft, year: event.target.value })} />
        </PageHeader>
        <RankedAlert />
        {!valid && <p role="alert">Enter a year between 1900 and 2100.</p>}
        {!pending && <RequestStatus query={query} />}
        {!pending && query.data && <GroupedSongs songList={query.data} context="season" />}
    </>;
}
