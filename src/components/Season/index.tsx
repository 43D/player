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

function SeasonPage({ year, season }: { year: string; season: SeasonType }) {
    const navigate = useNavigate();
    const [draft, setDraft] = useState(year);
    const valid = /^\d{4}$/.test(draft) && +draft >= 1900 && +draft <= 2100;
    const pending = draft !== year;
    const title = season + " " + year;
    const changeYear = useDebouncedCallback((next: string) => navigate(`/season/${next}/${season}`), 450);
    const query = useSongs(valid && !pending ? title : null, () => api.fetchSeasonSongs(season, Number(year)));
    return <>
        <PageHeader title={valid ? season + " " + draft : "Invalid year"} share={valid && !pending}>
            <select className="form-select form-select-sm w-auto" id="inputSeason" aria-label="Season" value={season} disabled={!valid}
                onChange={event => {
                    changeYear.cancel();
                    navigate(`/season/${draft}/${event.target.value}`);
                }}>
                {seasons.map(value => <option key={value}>{value}</option>)}
            </select>
            <input type="number" className="form-control form-control-sm" id="inputYear" min="1900" max="2100" aria-label="Year"
                value={draft} onChange={event => {
                    const next = event.target.value;
                    setDraft(next);
                    changeYear.cancel();
                    if (next !== year && /^\d{4}$/.test(next) && +next >= 1900 && +next <= 2100) changeYear(next);
                }} />
        </PageHeader>
        <RankedAlert />
        {!valid && <p role="alert">Enter a year between 1900 and 2100.</p>}
        <RequestStatus query={query} />
        {query.data && <GroupedSongs songList={query.data} context="season" />}
    </>;
}
