import { HashRouter } from "react-router-dom";
import RoutesApp from "./route/RoutesApp";
import { ASPDatabase } from "./services/database/DexieDB";
import useDexieDB, { type iDexieDB } from "./services/database/useDexieDB";
import MediaDispatchEvent, { type iMediaDispatchEvent } from "./services/events/MediaDispatchEvent";
import AniSongApi from "./services/infra/AniSong/AniSongApi";
import type { iAniSongApi } from "./services/infra/AniSong/iAniSongApi";
import AnnApi from "./services/infra/Ann/AnnApi";
import type { iAnnApi } from "./services/infra/Ann/iAnnApi";
import type { iJikanApi } from "./services/infra/Jikan/iJikanApi";
import JikanApi from "./services/infra/Jikan/JikanApi";
import { useEffect } from "react";

export type ApisProps = {
    aniSongApi: iAniSongApi;
    annApi: iAnnApi;
    jikanApi: iJikanApi;
    dexieDB: iDexieDB;
    mediaDispatchEvent: iMediaDispatchEvent;
};

const App = () => {
    const db = new ASPDatabase();
    const apis: ApisProps = {
        aniSongApi: AniSongApi(),
        annApi: AnnApi(),
        jikanApi: JikanApi(),
        dexieDB: useDexieDB(db),
        mediaDispatchEvent: MediaDispatchEvent(),
    };

    const handleDexieDBReady = () => {
        apis.dexieDB.getQueue()
            .then((queue) => {
                if (!queue) {
                    queue = { id: 1, songsCollections: [] };
                    apis.dexieDB.saveQueue([]);
                }
                window.queue = {
                    id: queue.id || 1,
                    songsCollections: queue.songsCollections,
                };
                apis.mediaDispatchEvent.restoreQueue();
            });
    };

    useEffect(() => {
        window.addEventListener("dexieDBReady", handleDexieDBReady);
        return () => {
            window.removeEventListener("dexieDBReady", handleDexieDBReady);
        };
    }, []);

    return (<>
        <HashRouter>
            <RoutesApp apis={apis} />
        </HashRouter>
    </>)
}

export default App