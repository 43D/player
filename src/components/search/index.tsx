import { useParams } from "react-router-dom";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import { useSongs } from "../../services/resources";
import PageHeader from "../PageHeader";
import RankedAlert from "../RankedAlert";
import RequestStatus from "../RequestStatus";
import GroupedSongs from "../card/GroupedSongs";

const api = AniSongApi();

export default function SearchIndex() {
    const term = useParams().parse?.trim() ?? "";
    const query = useSongs(term || null, () => api.fetchAllSong(term));
    return <>
        <PageHeader title={term} share={!!term} />
        <RankedAlert />
        {!term && <p>Enter an anime, song or artist in the search bar.</p>}
        <RequestStatus query={query} />
        {query.data && <GroupedSongs context="search" songList={query.data} />}
    </>;
}
