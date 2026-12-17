import { useMessages } from "../services/preferences";
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Player from "../components/player/Player";
import PlayerController from "../components/player/PlayerController";
import QueueList from "../components/player/QueueList";
import { useControls, type Panel } from "../components/player/controls";
import ModalsIndex from "../components/modals";
import { player } from "../services/player";
import { notify } from "../services/feedback";
import TopBarTemplate from "./TopBarTemplate";

function Notices() {
    const [message, setMessage] = useState("");
    useEffect(() => {
        let timer: number;
        const show = (event: Event) => {
            setMessage((event as CustomEvent<string>).detail);
            window.clearTimeout(timer);
            timer = window.setTimeout(() => setMessage(""), 3000);
        };
        window.addEventListener("playerNotice", show);
        return () => {
            window.removeEventListener("playerNotice", show);
            window.clearTimeout(timer);
        };
    }, []);
    return <div role="status" className="player-notice">{message}</div>;
}

export default function MainTemplate({ children }: { children: ReactNode }) {
    const t = useMessages();
    const { key } = useLocation();
    const hasVideo = useSyncExternalStore(player.subscribe, () => {
        const { loading, source } = player.snapshot();
        return source ? source.video : loading;
    });
    const [open, setOpen] = useState<{ route: string; panel: Panel }>({ route: key, panel: null });
    if (open.route !== key || (open.panel === "video" && !hasVideo)) {
        setOpen({ route: key, panel: null });
    }
    const panel = open.panel;
    const toggle = useCallback((next: Panel) => {
        if (next === "video" && !hasVideo) return notify(t.noVideo);
        setOpen(previous => ({ route: key, panel: previous.panel === next ? null : next }));
    }, [hasVideo, key, t.noVideo]);

    useControls(toggle);
    useEffect(() => { window.scrollTo(0, 0); }, [key, panel]);

    return <>
        <TopBarTemplate />
        <main className="container-fluid" hidden={!!panel}>{children}</main>
        <Player visible={panel === "video"} />
        {panel === "queue" && <QueueList close={() => toggle(null)} />}
        <PlayerController panel={panel} toggle={toggle} />
        <Notices key={t.locale} />
        <ModalsIndex />
    </>;
}
