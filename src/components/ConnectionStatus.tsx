import { useEffect, useState } from "react";
import { useMessages } from "../services/preferences";

export default function ConnectionStatus() {
    const t = useMessages();
    const [online, setOnline] = useState(navigator.onLine);
    const [waiting, setWaiting] = useState<ServiceWorker>();

    useEffect(() => {
        const events = new AbortController();
        const options = { signal: events.signal };
        const sync = () => setOnline(navigator.onLine);
        window.addEventListener("online", sync, options);
        window.addEventListener("offline", sync, options);
        if (import.meta.env.PROD && "serviceWorker" in navigator && !location.hostname.endsWith(".discordsays.com")) {
            navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js").then(registration => {
                if (events.signal.aborted) return;
                const check = () => {
                    if (registration.waiting && navigator.serviceWorker.controller) setWaiting(registration.waiting);
                };
                const monitor = () => registration.installing?.addEventListener("statechange", check, options);
                check();
                monitor();
                registration.addEventListener("updatefound", monitor, options);
                window.addEventListener("online", () => registration.update().catch(() => {}), options);
            }).catch(() => { /* A blocked worker must not prevent playback. */ });
        }
        return () => events.abort();
    }, []);

    function activate() {
        navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
        waiting?.postMessage("activate");
    }

    return <>
        {!online && <div role="status" className="bg-warning-subtle text-center py-1">{t.offline}</div>}
        {waiting && <div className="text-center py-1"><button className="btn btn-sm btn-accent" onClick={activate}>{t.updateApp}</button></div>}
    </>;
}
