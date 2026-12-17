import { seasonText } from "../../i18n";
import { useMessages } from "../../services/preferences";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { library } from "../../services/database/useDexieDB";
import { useResource, useSongs } from "../../services/resources";
import AnnApi from "../../services/infra/Ann/AnnApi";
import AniSongApi from "../../services/infra/AniSong/AniSongApi";
import JikanApi from "../../services/infra/Jikan/JikanApi";
import AnimeInformation from "./AnimeInformation";
import NotFoundIndex from "../not_found";
import PageHeader from "../PageHeader";
import GroupedSongs from "../card/GroupedSongs";
import RequestStatus from "../RequestStatus";

const annApi = AnnApi();
const api = AniSongApi();
const jikan = JikanApi();

export default function AnimeIndex() {
    const id = Number(useParams().idAnime);
    return Number.isSafeInteger(id) && id > 0 ? <Anime key={id} id={id} /> : <NotFoundIndex />;
}

function Anime({ id }: { id: number }) {
    const t = useMessages();
    const [information, setInformation] = useState(false);
    const tracks = useSongs(String(id), () => api.fetchSongById(id));
    const ann = useResource(id, () => annApi.getAnimeData(id));
    const songs = (tracks.data ?? []).slice().sort((a, b) => a.songName.localeCompare(b.songName));
    const malId = songs.find(song => song.linked_ids?.myanimelist)?.linked_ids.myanimelist;
    const mal = useResource(malId, () => jikan.getAnimeData(malId!));
    const anime = mal.data?.data;
    const first = songs[0];
    const name = first?.animeJPName || ann.data?.mainName || ann.data?.name || first?.animeENName || "";
    const english = anime?.titleEnglish || first?.animeENName;
    const season = seasonText([anime?.season, anime?.year].filter(Boolean).join(" ") || first?.animeVintage || ann.data?.year, t);
    const type = anime?.type || ann.data?.type || first?.animeType;
    const subtitle = [english !== name && english, season, type].filter(Boolean).join(" · ");
    const cover = anime?.images?.large || ann.data?.image_cover;
    const showInfo = information || (!tracks.loading && !songs.length);

    useEffect(() => {
        if (cover) void library.putThumbnail(id, cover).catch(() => undefined);
    }, [cover, id]);

    useEffect(() => {
        if (!name) return;
        const oldTitle = document.title;
        document.title = "Anime Song Player · " + name;
        const description = t.listenFrom + " " + name;
        const original = new Map<HTMLMetaElement, string>();
        for (const node of document.head.querySelectorAll<HTMLMetaElement>("meta[name=description],meta[property]")) {
            const field = (node.getAttribute("property") || node.name).split(":").at(-1);
            const value = field === "description" ? description : field === "title" ? document.title :
                field === "url" ? location.href : field === "image" ? cover : undefined;
            if (value) {
                original.set(node, node.content);
                node.content = value;
            }
        }
        return () => {
            document.title = oldTitle;
            original.forEach((value, node) => { node.content = value; });
        };
    }, [name, cover, t.listenFrom]);

    return <>
        <PageHeader title={name} subtitle={subtitle} share songs={songs}>
            <div className="section-tabs" role="group" aria-label={t.animeView}>
                <button aria-pressed={!showInfo} disabled={!songs.length} onClick={() => setInformation(false)}>{t.songList}</button>
                <button aria-pressed={showInfo} onClick={() => setInformation(true)}>{t.information}</button>
            </div>
        </PageHeader>
        <RequestStatus query={tracks} />
        {tracks.data?.length === 0 && <p className="text-body-secondary">{t.noAnimeSongs}</p>}
        {showInfo ? <>
            <RequestStatus query={ann} />
            <RequestStatus query={mal} />
            {(ann.data || anime) && <AnimeInformation id={id} ann={ann.data} anime={anime} cover={cover} />}
        </> : tracks.data && <GroupedSongs songList={songs} context="anime" />}
    </>;
}
