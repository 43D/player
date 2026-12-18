import { useSyncExternalStore } from "react";
import { Membership } from "./components/card/membership";
import { useResource } from "./services/resources";
import { db } from "./services/database/useDexieDB";
import { player } from "./services/player";
import { HashRouter } from "react-router-dom";
import RoutesApp from "./route/RoutesApp";
import MainTemplate from "./template/MainTemplate";

export default function App() {
    const lists = useResource("membership", () => db.playlists.toArray(), true).data ?? [];
    const downloads = useResource("downloads", () => db.media.toCollection().primaryKeys(), true);
    const queue = useSyncExternalStore(player.subscribe, () => player.snapshot().ids);
    const membership = {
        lists, downloaded: new Set(downloads.data), inPlaylist: new Set(lists.flatMap(list => list.songsCollections)),
        inQueue: new Set(queue), favorites: new Set(lists.find(p => p.favorites)?.songsCollections ?? []),
    };
    return <Membership.Provider value={membership}><HashRouter>
        <MainTemplate>
            <RoutesApp />
        </MainTemplate>
    </HashRouter></Membership.Provider>;
}
