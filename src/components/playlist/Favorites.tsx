import { useMessages } from "../../services/preferences";
import { db, library } from "../../services/database/useDexieDB";
import { useResource } from "../../services/resources";
import PageHeader from "../PageHeader";
import RequestStatus from "../RequestStatus";
import GroupedSongs from "../card/GroupedSongs";
import DownloadStorage from "../DownloadStorage";

export default function Favorites({ offline = false }: { offline?: boolean }) {
    const t = useMessages();
    const query = useResource(offline ? "offline" : "favorites", async () => {
        if (offline) return library.getSongsByIds(await db.media.toCollection().primaryKeys());
        const list = await db.playlists.filter(row => !!row.favorites).first();
        return library.getSongsByIds(list?.songsCollections ?? []);
    }, true);
    return <>
        <PageHeader title={offline ? t.downloads : t.favorite} songs={query.data} />
        {offline && <DownloadStorage />}
        {offline && query.data?.length === 0 && <p>{t.offlineHelp}</p>}
        <RequestStatus query={query} />
        {query.data && <GroupedSongs context="playlist" songList={query.data} />}
    </>;
}
