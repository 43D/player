import { getMessages } from "../../i18n/index.ts";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { player } from "../../services/player";
import { configure, getConfig } from "../../services/preferences";
import type { Quality } from "../../services/settings";
import { notify } from "../../services/feedback";

export type Panel = "video" | "queue" | null;

export function setVolume(value: number) {
    const volume = Math.max(0, Math.min(100, value));
    configure({ volume, muted: false });
    player.volume();
}

export function mute() {
    configure({ muted: !getConfig().muted });
    player.volume();
}

export function setQuality(quality: Quality) {
    configure({ stremingQuality: quality });
    const t = getMessages();
    player.changeSource();
    notify(t.sourceChanged + " · " + { AQ: t.audio, MQ: "480p", HQ: "720p" }[quality]);
}

export const toggleLoop = () => configure({ loop: !getConfig().loop, repeatOne: false });

export function useControls(toggle: (panel: Panel) => void) {
    const navigate = useNavigate();
    const clickedControl = useRef<Element | null>(null);

    useEffect(() => {
        // Keep focus in place after a click. Space still activates controls reached with Tab.
        function pointerDown(event: PointerEvent) {
            clickedControl.current = event.button === 0 && event.target instanceof Element
                ? event.target.closest("button, a") : null;
        }
        function focusOut(event: FocusEvent) {
            if (event.target === clickedControl.current) clickedControl.current = null;
        }
        window.addEventListener("pointerdown", pointerDown, true);
        window.addEventListener("focusout", focusOut, true);
        return () => {
            window.removeEventListener("pointerdown", pointerDown, true);
            window.removeEventListener("focusout", focusOut, true);
        };
    }, []);

    useEffect(() => {
        function keydown(event: KeyboardEvent) {
            if (event.altKey || event.metaKey || event.ctrlKey || event.isComposing || event.defaultPrevented) return;
            const element = event.target;
            if (document.querySelector(".modal.show, dialog[open]")) return;
            if (element instanceof HTMLElement && (element.isContentEditable || element.closest("input,textarea,select,summary,[role=menu]"))) return;
            const { song, time, current } = player.snapshot();
            if (event.key === " " && element instanceof Element) {
                const control = element.closest("button, a");
                if (control && (!current || control !== clickedControl.current)) return;
            }
            const keys: Record<string, () => void> = {
                " ": () => player.toggle(),
                ",": () => player.step(-1), "<": () => player.step(-1),
                ".": () => player.step(1), ">": () => player.step(1),
                arrowup: () => setVolume(getConfig().volume + 5),
                arrowdown: () => setVolume(getConfig().volume - 5),
                arrowleft: () => player.seek(time - 5),
                arrowright: () => player.seek(time + 5),
                m: mute, l: toggleLoop,
                s: () => player.shuffle(),
                z: () => player.link(),
                q: () => toggle("queue"),
                v: () => toggle("video"),
                f: () => player.videoMode("fullscreen"),
                p: () => player.videoMode("pip"),
                x: () => { if (song?.annId) navigate("/anime/" + song.annId); },
                c: () => { if (song?.artists[0]) navigate("/artist/" + song.artists[0].id); },
                e: () => setQuality("AQ"), r: () => setQuality("MQ"), t: () => setQuality("HQ"),
            };
            const pressed = event.key.toLowerCase();
            const overrides = getConfig().shortcuts;
            const key = Object.keys(overrides).find(action => overrides[action] === pressed)
                ?? (overrides[pressed] ? "" : pressed);
            if (!Object.hasOwn(keys, key)) return;
            event.preventDefault();
            if (!event.repeat || key.startsWith("arrow")) keys[key]();
        }
        window.addEventListener("keydown", keydown);
        return () => window.removeEventListener("keydown", keydown);
    }, [navigate, toggle]);

    useEffect(() => {
        if (!("mediaSession" in navigator)) return;
        const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
            ["play", () => player.play()], ["pause", () => player.pause()],
            ["nexttrack", () => player.step(1)], ["previoustrack", () => player.step(-1)],
            ["seekto", event => player.seek(event.seekTime ?? 0)],
            ["seekbackward", event => player.seek(player.snapshot().time - (event.seekOffset ?? 5))],
            ["seekforward", event => player.seek(player.snapshot().time + (event.seekOffset ?? 5))],
        ];
        const registered: MediaSessionAction[] = [];
        for (const [action, handler] of actions) {
            try {
                navigator.mediaSession.setActionHandler(action, handler);
                registered.push(action);
            } catch {
                // Browser support varies by action.
            }
        }
        return () => registered.forEach(action => navigator.mediaSession.setActionHandler(action, null));
    }, []);
}
