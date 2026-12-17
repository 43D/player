import { useMessages } from "../../services/preferences";
import PageHeader from "../PageHeader";

export default function AboutIndex() {
    const t = useMessages();
    return <>
        <PageHeader title="Anime Song Player" />
        <p>{t.aboutText}</p>
        <p>{t.musicData} <a href="https://anisongdb.com/">AniSong Database</a>. {t.animeData} <a href="https://www.animenewsnetwork.com/">Anime News Network</a> {t.viaJikan}</p>
        <a href="https://github.com/43D/player">{t.source}</a>
    </>;
}
