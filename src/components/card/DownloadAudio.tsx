import { useContext, useSyncExternalStore } from "react";
import { isDownloading, saveAudio, subscribeDownloads } from "../../services/database/offline";
import { notify } from "../../services/feedback";
import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import { audioFileName } from "../../services/mediaSources";
import { useMessages } from "../../services/preferences";
import { Membership } from "./membership";

export default function DownloadAudio({ song }: { song: JsonSong }) {
    const t = useMessages();
    const saved = useContext(Membership).downloaded.has(song.annSongId);
    const busy = useSyncExternalStore(subscribeDownloads, () => isDownloading(song.annSongId));
    const available = !!audioFileName(song.audio);
    const label = saved ? t.savedOffline : busy ? t.downloadingAudio : available ? t.downloadAudio : t.noAudio;
    const icon = saved ? "bi-check-circle-fill" : available ? "bi-download" : "bi-cloud-slash";
    return <button type="button" className={"btn btn-sm download-audio flex-shrink-0" + (saved ? " is-saved" : "")} title={label}
        disabled={saved || busy || !available} aria-label={label + " · " + song.songName} aria-busy={busy}
        onClick={() => saveAudio(song, "manual").catch(() => notify(t.offlineFailed))}>
        {busy ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> :
            <i aria-hidden="true" className={"bi " + icon} />}
    </button>;
}
