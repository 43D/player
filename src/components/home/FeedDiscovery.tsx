import { useRef, useState } from "react";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import SongCardList from "../card/SongCardList";
import type { iMediaDispatchEvent } from "../../services/events/MediaDispatchEvent";

type Props = {
    songs: JsonSong[];
    mediaDispatchEvent: iMediaDispatchEvent;
};

const FeedDiscovery = ({ songs, mediaDispatchEvent }: Props) => {
    const feedDiscovery = useRef<HTMLDivElement>(null);
    const [nameBtn, setNameBtn] = useState<string>("Show more...");

    const showMoreFeed = () => {
        setNameBtn("Show more...");
        if (feedDiscovery.current) {
            const style = (feedDiscovery.current.style.maxHeight == 'none') ? "245px" : "none";
            feedDiscovery.current.style.maxHeight = style;
            if (style == "none")
                setNameBtn("Show less...");
        }
    };

    return (
        <div className="col-12 feed-component border-light" ref={feedDiscovery} style={{ minHeight: "320px"}}>
            <div className="d-flex justify-content-between align-items-end mb-2 mt-2">
                <h4 className="mb-0">Discovery</h4>
                <button className="btn btn-sm btn-outline-light card-click" onClick={showMoreFeed}>{nameBtn}</button>
            </div>
            {songs.length === 0 &&
                <div>
                    <p>Buscando algo...</p>
                </div>
            }
            {songs.length > 0 && <SongCardList songList={songs} mediaDispatchEvent={mediaDispatchEvent} />}
        </div>
    )
}

export default FeedDiscovery