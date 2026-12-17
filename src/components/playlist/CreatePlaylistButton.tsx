import { useMessages } from "../../services/preferences";
import { useState } from "react";
import PlaylistCreateModal from "../modals/PlaylistCreateModal";

type Props = {
    source?: { title: string; ids: readonly number[] };
    label?: string;
    link?: boolean;
};

export default function CreatePlaylistButton({ source, label, link }: Props) {
    const t = useMessages();
    // Freeze the order while the dialog is open, even if playback changes the ranking.
    const [draft, setDraft] = useState<{ title: string; ids: number[] } | null>();
    return <>
        <button type="button" className={link ? "btn btn-link p-0 align-baseline" : "btn btn-sm btn-accent"}
            disabled={source?.ids.length === 0}
            onClick={() => setDraft(source ? { title: source.title, ids: [...source.ids] } : null)}>
            {source && <i aria-hidden="true" className="bi bi-plus-lg me-1" />}{label ?? t.createPlaylist}
        </button>
        {draft !== undefined && <PlaylistCreateModal source={draft ?? undefined} close={() => setDraft(undefined)} />}
    </>;
}
