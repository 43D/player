import { usePageFilter, useMessages } from "../../services/preferences";
import { useParams, Link } from "react-router-dom";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import type { Person } from "../../services/infra/AniSong/iAniSongApi";
import { useSongs } from "../../services/resources";
import PageHeader from "../PageHeader";
import GroupedSongs from "../card/GroupedSongs";
import RequestStatus from "../RequestStatus";
import NotFoundIndex from "../not_found";

const roles = { All: null, Artist: "artists", Composer: "composers", Arranger: "arrangers" } as const;

function findPerson(people: Person[], id: number) {
    return people.find(person => person.id === id)
        ?? people.flatMap(person => person.members ?? []).find(member => member.id === id);
}

export default function ArtistIndex() {
    const id = Number(useParams().idArtist);
    return Number.isSafeInteger(id) && id > 0 ? <Artist key={id} id={id} /> : <NotFoundIndex />;
}

function Artist({ id }: { id: number }) {
    const t = useMessages();
    const [role, setRole] = usePageFilter("role");
    const query = useSongs(String(id), signal => AniSongApi(signal).fetchArtistComposerById(id));
    const all = query.data ?? [];
    const person = findPerson(all.flatMap(song => [...song.artists, ...song.composers, ...song.arrangers]), id);
    const field = roles[role];
    const songs = all.filter(song => !field || findPerson(song[field], id))
        .sort((a, b) => a.songName.localeCompare(b.songName));
    return <>
        <PageHeader title={person?.names.join("; ") || t.Artist + " #" + id} share songs={songs} />
        {all.length > 0 && <div className="mb-3 small text-body-secondary">
            {t.songCount(all.length)} · {t.Anime} ({new Set(all.map(song => song.annId)).size})
            {(["Artist", "Composer", "Arranger"] as const).map(key =>
                <span key={key}> · {t[key]} ({all.filter(song => findPerson(song[roles[key]], id)).length})</span>)}
            {!!person?.members?.length && <div>{t.members} · {person.members.map(member =>
                <Link className="me-2" key={member.id} to={"/artist/" + member.id}>{member.names[0]}</Link>)}</div>}
        </div>}
        <div className="filter-row mb-2" role="group" aria-label={t.role}>
            <span>{t.role}</span>
            {(Object.keys(roles) as (keyof typeof roles)[]).map(key =>
                <button key={key} className="filter-chip" aria-pressed={role === key}
                    onClick={() => setRole(key)}>{t[key]}</button>)}
        </div>
        <RequestStatus query={query} />
        {query.data && <GroupedSongs context="artist" songList={songs} />}
    </>;
}
