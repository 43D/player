import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { sharePage } from "../services/feedback";
import { player } from "../services/player";
import { useConfig, useMessages } from "../services/preferences";
import type { JsonSong } from "../services/infra/AniSong/iAniSongApi";

type Props = {
    title: string;
    subtitle?: string;
    share?: boolean;
    shareURL?: string;
    shareDisabled?: boolean;
    songs?: JsonSong[];
    children?: ReactNode;
};

export default function PageHeader({ title, subtitle, share, shareURL, shareDisabled, songs, children }: Props) {
    const t = useMessages();
    const navigate = useNavigate();
    const config = useConfig();
    return <header className="page-header bg-body border-bottom pt-2 pb-2 mb-3">
        <div className="d-flex flex-wrap gap-2 align-items-center">
            <button className="btn btn-sm btn-outline-secondary" aria-label={t.back} onClick={() => navigate(-1)}><i aria-hidden="true" className="bi bi-chevron-left" /></button>
            {songs && <button className="btn btn-sm btn-accent" disabled={!songs.length}
                onClick={() => player.playCollection(songs.map(song => song.annSongId))}><i aria-hidden="true" className="bi bi-play-fill me-1" />{t.playAll}</button>}
            {share && <button className="btn btn-sm btn-outline-secondary" disabled={!title || shareDisabled} onClick={() => sharePage(title, shareURL)}><i aria-hidden="true" className="bi bi-share me-1" />{t.share}</button>}
            {children}
        </div>
        {!config.disableTitles && title && <h1 className="h4 mt-2 mb-0">{title}</h1>}
        {!config.disableTitles && subtitle && <small className="text-body-secondary">{subtitle}</small>}
    </header>;
}
