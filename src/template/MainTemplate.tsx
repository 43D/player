import { useEffect, useState } from "react";
import Player from "../components/player/Player";
import TopBarTemplate from "./TopBarTemplate";
import PlayerController from "../components/player/PlayerController";
import QueueList from "../components/player/QueueList";
import ModalsIndex from "../components/modals";
import type { ApisProps } from "../App";

type Props = {
    children: React.JSX.Element;
    apis: ApisProps;
}

const MainTemplate = ({ children, apis }: Props) => {
    const [showVideo, setShowVideo] = useState<boolean>(false);
    const [showQueue, setShowQueue] = useState<boolean>(false);

    const toggleShowVideo = () => {
        setShowVideo(prevState => !prevState);
        setShowQueue(false);
    };

    const toggleShowQueue = () => {
        setShowQueue(prevState => !prevState);
        setShowVideo(false);
    };

    const hiddenVideoModal = () => setShowVideo(false);

    useEffect(() => {
        window.addEventListener("showVideoModal", toggleShowVideo);
        window.addEventListener("showQueueModal", toggleShowQueue);
        window.addEventListener("hiddenVideoModal", hiddenVideoModal);

        return () => {
            window.removeEventListener("showVideoModal", toggleShowVideo);
            window.removeEventListener("showQueueModal", toggleShowQueue);
            window.removeEventListener("hiddenVideoModal", hiddenVideoModal);
        };
    }, []);

    return (<>
        <TopBarTemplate />
        <div className={`container-fluid ${(showVideo || showQueue) ? "d-none" : ""}`}>
            {children}
        </div>
        <div className={`d-flex ${(showVideo) ? "" : "d-none"}`}>
            <Player apis={apis} />
        </div>
        <div className={`d-flex ${(showQueue) ? "" : "d-none"}`}>
            <QueueList />
        </div>
        <PlayerController mediaDispatchEvent={apis.mediaDispatchEvent} />
        <ModalsIndex apis={apis} />
    </>)
}

export default MainTemplate