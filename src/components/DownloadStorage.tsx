import { useContext, useEffect, useState } from "react";
import { estimateStorage, MiB, validDownloadLimit } from "../services/database/downloadPolicy";
import { downloadError, setAutomaticLimit } from "../services/database/offline";
import { useConfig, useMessages } from "../services/preferences";
import { Membership } from "./card/membership";

function formatSize(bytes: number, locale: string) {
    const unit = bytes >= 1024 * MiB ? "GiB" : bytes >= MiB || !bytes ? "MiB" : "KiB";
    const divisor = unit === "GiB" ? 1024 * MiB : unit === "MiB" ? MiB : 1024;
    return (bytes / divisor).toLocaleString(locale, { maximumFractionDigits: 2 }) + " " + unit;
}

function LimitForm({ limit }: { limit: number }) {
    const t = useMessages();
    const [value, setValue] = useState(String(limit));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const next = Number(value);
    return <form className="mb-2" onSubmit={async event => {
        event.preventDefault();
        if (!validDownloadLimit(next) || next === limit || busy) return;
        setBusy(true);
        setError("");
        try { await setAutomaticLimit(next); }
        catch (err) { setError(t[downloadError(err)]); }
        finally { setBusy(false); }
    }}>
        <label htmlFor="automatic-limit">{t.automaticLimit} (MiB)</label>
        <div className="input-group input-group-sm mt-1">
            <input id="automatic-limit" className="form-control" type="number" min="1" step="1" required
                value={value} onChange={event => setValue(event.target.value)} disabled={busy} />
            <button className="btn btn-outline-secondary" disabled={busy || next === limit || !validDownloadLimit(next)}>
                {t.applyLimit}
            </button>
        </div>
        <p className="text-body-secondary mt-1 mb-0">{t.limitHint}</p>
        {error && <p className="text-danger" role="alert">{error}</p>}
    </form>;
}

export default function DownloadStorage({ settings = false }: { settings?: boolean }) {
    const t = useMessages();
    const { automaticLimitMiB } = useConfig();
    const { downloads } = useContext(Membership);
    const [estimate, setEstimate] = useState<Awaited<ReturnType<typeof estimateStorage>>>();
    const [revision, refresh] = useState(0);
    useEffect(() => {
        const modal = settings ? document.getElementById("configsModal") : null;
        let current = true;
        const update = async () => {
            if (modal && !modal.classList.contains("show")) return;
            const result = await estimateStorage();
            if (current) setEstimate(result);
        };
        void update();
        modal?.addEventListener("shown.bs.modal", update);
        window.addEventListener("focus", update);
        return () => {
            current = false;
            modal?.removeEventListener("shown.bs.modal", update);
            window.removeEventListener("focus", update);
        };
    }, [downloads, settings, revision]);

    const format = (bytes: number) => formatSize(bytes, t.locale);
    const cap = automaticLimitMiB * MiB;
    return <section className={settings ? "small mt-3" : "small border rounded p-3 my-3"} aria-label={t.downloadStorage}>
        {settings && <LimitForm key={automaticLimitMiB} limit={automaticLimitMiB} />}
        {downloads && <>
            <div className="d-flex flex-wrap justify-content-between gap-1">
                <strong>{t.automaticDownloads}</strong>
                <span className="text-nowrap">{format(downloads.automaticBytes)} / {format(cap)}</span>
            </div>
            <progress className="w-100" aria-label={t.automaticDownloads} max={cap} value={downloads.automaticBytes} />
            <div>{t.automaticFree} · <span className="text-nowrap">{format(Math.max(0, cap - downloads.automaticBytes))}</span></div>
            <div>{t.manualDownloads} · <span className="text-nowrap">{format(downloads.manualBytes)}</span></div>
        </>}
        <div className="d-flex align-items-center gap-2 border-top mt-2 pt-2">
            <div className="me-auto">{estimate ? <>
                <div>{t.used} · <span className="text-nowrap">{format(estimate.usage)}</span></div>
                <div>{t.siteFree} · <strong className="text-nowrap">{format(estimate.free)}</strong></div>
            </> : t.unknownQuota}</div>
            <button type="button" className="btn btn-sm btn-outline-secondary" aria-label={t.refreshStorage}
                title={t.refreshStorage} onClick={() => refresh(n => n + 1)}><i className="bi bi-arrow-clockwise" aria-hidden="true" /></button>
        </div>
        {!settings && !!downloads?.automatic.size && <p className="mt-2 mb-0 text-body-secondary">
            <i className="bi bi-cloud-check me-1" aria-hidden="true" />{t.keepHint}
        </p>}
    </section>;
}
