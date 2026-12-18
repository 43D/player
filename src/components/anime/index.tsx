import AnimeExtras from "./AnimeExtras";
import { catalogText, seasonText } from "../../i18n";
import { useMessages, useConfig } from "../../services/preferences";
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


export default function AnimeIndex() {
    const id = Number(useParams().idAnime);
    return Number.isSafeInteger(id) && id > 0 ? <Anime key={id} id={id} /> : <NotFoundIndex />;
}

function Anime({ id }: { id: number }) {
    const t = useMessages();
    const [tab, setTab] = useState<"songList" | "information" | "gallery" | "statistics">("songList");
    const tracks = useSongs(String(id), signal => AniSongApi(signal).fetchSongById(id));
    const ann = useResource(id, signal => AnnApi(signal).getAnimeData(id));
    const songs = (tracks.data ?? []).slice().sort((a, b) => a.songName.localeCompare(b.songName));
    const directId = songs.find(song => song.linked_ids?.myanimelist)?.linked_ids.myanimelist;
    const names = [ann.data?.name, ann.data?.mainName, songs[0]?.animeENName, songs[0]?.animeJPName,
        ...(ann.data?.titles ?? [])].filter((name): name is string => !!name);
    const year = ann.data?.year || songs[0]?.animeVintage?.match(/\d{4}/)?.[0];
    const lookup = useResource(!directId && !tracks.loading && !ann.loading && year && names.length ? id : null,
        signal => JikanApi(signal).findAnime(names, year!));
    const malId = directId ?? lookup.data;
    const mal = useResource(malId, signal => JikanApi(signal).getAnimeData(malId!));
    const anime = mal.data?.data;
    const first = songs[0];
    const links = first?.linked_ids;
    const japanese = first?.animeJPName || ann.data?.mainName || ann.data?.name || first?.animeENName || "";
    const english = anime?.titleEnglish || first?.animeENName;
    const { japaneseTitles } = useConfig();
    const name = japaneseTitles ? japanese || english || "" : english || japanese;
    const alternate = japaneseTitles ? english : japanese;
    const season = seasonText([anime?.season, anime?.year].filter(Boolean).join(" ") || first?.animeVintage || ann.data?.year, t);
    const type = catalogText(anime?.type || ann.data?.type || first?.animeType, t);
    const subtitle = [alternate !== name && alternate, season, type].filter(Boolean).join(" · ");
    const cover = anime?.images?.large || ann.data?.image_cover;
    const active = tab === "songList" && !tracks.loading && !songs.length ? "information" : tab;

    useEffect(() => {
        if (cover || anime?.genres?.length) void library.putThumbnail(id, cover ?? "", anime?.genres?.map(genre => genre.name)).catch(() => undefined);
    }, [cover, id, anime?.genres]);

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
                {(["songList", "information", "gallery", "statistics"] as const).map(key =>
                    <button key={key} aria-pressed={active === key} disabled={key === "songList" && !songs.length}
                        onClick={() => setTab(key)}>{t[key]}</button>)}
            </div>
        </PageHeader>
        <RequestStatus query={tracks} />
        {tracks.data?.length === 0 && <p className="text-body-secondary">{t.noAnimeSongs}</p>}
        {active === "gallery" || active === "statistics"
            ? <AnimeExtras id={malId ?? undefined} gallery={active === "gallery"} />
            : active === "information" ? <>
            {links && <div className="d-flex gap-3 flex-wrap mb-3">
                {links.anilist && <a href={"https://anilist.co/anime/" + links.anilist} target="_blank" rel="noreferrer">AniList</a>}
                {links.anidb && <a href={"https://anidb.net/anime/" + links.anidb} target="_blank" rel="noreferrer">AniDB</a>}
                {links.kitsu && <a href={"https://kitsu.io/anime/" + links.kitsu} target="_blank" rel="noreferrer">Kitsu</a>}
            </div>}
            <RequestStatus query={ann} />
            {ann.error && <a href={"https://www.animenewsnetwork.com/encyclopedia/anime.php?id=" + id}
                target="_blank" rel="noreferrer">{t.openAnn}</a>}
            <RequestStatus query={lookup} />
            <RequestStatus query={mal} />
            {(ann.data || anime) && <AnimeInformation id={id} ann={ann.data} anime={anime} cover={cover} />}
        </> : tracks.data && <GroupedSongs songList={songs} context="anime" />}
    </>;
}
