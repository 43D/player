import type { ApisProps } from "../App";
import { useEffect, useState } from "react";
import type { JsonSong } from "../services/infra/AniSong/iAniSongApi";
import FeedDiscovery from "./home/FeedDiscovery";

type Props = {
    apis: ApisProps;
};

const MainIndex = ({ apis }: Props) => {
    const [dicoverySongs, setDiscoverySongs] = useState<JsonSong[]>([]);

    useEffect(() => {
        feedDiscovery();
    }, []);

    const feedDiscovery = () => apis.aniSongApi.fetchRandomAnime()
        .then((result) => {
            setDiscoverySongs(result);
            apis.dexieDB.putSongs(result);
        }).catch((error: any) => {
            console.error(error);
        });

    return (<>
        <div className="row">
            {window.configs.disableDiscovery === false &&
                <FeedDiscovery songs={dicoverySongs} mediaDispatchEvent={apis.mediaDispatchEvent} />
            }
        </div>
    </>)
}

export default MainIndex