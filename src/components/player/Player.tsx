import { useMessages } from "../../services/preferences";
import { useEffect, useRef } from "react";
import { player } from "../../services/player";

export default function Player({ visible }: { visible: boolean }) {
    const t = useMessages();
    const audio = useRef<HTMLAudioElement>(null);
    const video = useRef<HTMLVideoElement>(null);

    useEffect(() => player.attach(audio.current!, video.current!), []);

    return <>
        <audio id="audio" preload="metadata" ref={audio} />
        <section className="video-panel" hidden={!visible}>
            <video id="video" playsInline preload="metadata" ref={video} onClick={() => player.toggle()} />
            <div className="position-absolute top-0 end-0 d-flex gap-2 p-2">
                <button className="btn btn-dark" aria-label={t.fullscreen} onClick={() => player.videoMode("fullscreen")}><i className="bi bi-fullscreen" /></button>
                {document.pictureInPictureEnabled && <button className="btn btn-dark" aria-label={t.pip} onClick={() => player.videoMode("pip")}><i className="bi bi-pip" /></button>}
            </div>
        </section>
    </>;
}
