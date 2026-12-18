import { useContext, useState } from "react";
import { Membership } from "./membership";
import { editTracks } from "../../services/database/playlists";
import { useMessages } from "../../services/preferences";
import { notify } from "../../services/feedback";
import { player } from "../../services/player";
import CreatePlaylistButton from "../playlist/CreatePlaylistButton";

export default function BatchTools({ ids, current, selected, change }: {
    ids: number[]; current?: number; selected?: Set<number>; change: (ids?: Set<number>) => void;
}) {
    const t = useMessages();
    const { lists } = useContext(Membership);
    const [target, setTarget] = useState(0);
    const chosen = selected ? ids.filter(id => selected.has(id)) : ids;

    async function apply(id: number, remove = false) {
        if (remove && !confirm(t.removeMany)) return;
        try {
            await editTracks(id, chosen, remove);
            change();
            setTarget(0);
            notify(t.saved);
        } catch { notify(t.saveError); }
    }

    return <div className="d-flex gap-2 align-items-center flex-wrap mb-3">
        <button className="btn btn-sm btn-outline-secondary" onClick={() => change(selected ? undefined : new Set())}>
            {selected ? t.cancel : t.multi}
        </button>
        {selected && <>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => change(new Set(ids))}>{t.selectAll}</button>
            <span>{t.songCount(chosen.length)}</span>
            <CreatePlaylistButton source={{ title: "", ids: chosen }} />
            <button className="btn btn-sm btn-outline-secondary" disabled={!chosen.length}
                onClick={() => player.append(chosen)}>{t.append}</button>
            {current && <button className="btn btn-sm btn-outline-danger" disabled={!chosen.length}
                onClick={() => apply(current, true)}>{t.removePlaylist}</button>}
        </>}
        {(selected || current) && lists.some(list => list.id !== current) && <>
            <select className="form-select form-select-sm w-auto mw-100" aria-label={t.target} value={target}
                onChange={e => setTarget(Number(e.target.value))}>
                <option value="0">{t.selectPlaylist}</option>
                {lists.filter(p => p.id !== current).map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <button disabled={!target || !chosen.length} className="btn btn-sm btn-outline-secondary"
                onClick={() => apply(target)}>{t.addPlaylist}</button>
        </>}
    </div>;
}
