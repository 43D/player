import type { JsonSong } from "../../services/infra/AniSong/iAniSongApi";
import { attributes, choices, fields, type Criteria } from "../../services/filters";
import { catalogText, seasonText, songTypeText } from "../../i18n";
import { useMessages } from "../../services/preferences";

export default function SongFilters({ songs, criteria, update, search, total }: {
    songs: JsonSong[]; criteria: Criteria; update: (value: Criteria) => void; search: boolean; total: number;
}) {
    const t = useMessages();
    const values = songs.map(attributes);
    return <details className="mb-3">
        <summary>{search ? t.advanced : t.refine} · {total}/{songs.length}</summary>
        <div className="row g-2 mt-1">
            {fields.map(key => <label key={key} className="col-6 col-lg-3 small">{t[key]}
                <input className="form-control form-control-sm" type="search" value={criteria[key] || ""}
                    onChange={event => update({ ...criteria, [key]: event.target.value })} />
            </label>)}
            {choices.map(key => <label key={key} className="col-6 col-lg-3 small">{t[key]}
                <select className="form-select form-select-sm" value={criteria[key] || ""}
                    onChange={event => update({ ...criteria, [key]: event.target.value })}>
                    <option value="">{t.any}</option>
                    {[...new Set(values.map(item => item[key]).filter(Boolean))].sort().map(value =>
                        <option key={value} value={value}>{key === "season" ? seasonText(value, t) :
                            key === "songKind" ? songTypeText(value, t) : catalogText(value, t)}</option>)}
                </select>
            </label>)}
        </div>
        <button className="btn btn-sm btn-outline-secondary mt-2" onClick={() => update({})}>{t.reset}</button>
    </details>;
}
