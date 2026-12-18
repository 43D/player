import { configure, useConfig, useMessages } from "../../services/preferences";

export default function LayoutSettings() {
    const t = useMessages();
    const { hiddenSections, homeOrder, disableDiscovery, japaneseTitles, discoveryCount } = useConfig();

    function move(index: number, delta: number) {
        const order = homeOrder.slice();
        order.splice(index + delta, 0, ...order.splice(index, 1));
        configure({ homeOrder: order });
    }

    return <fieldset>
        <legend className="h6">{t.homeSections}</legend>
        {homeOrder.map((key, index) => <div key={key} className="d-flex align-items-center gap-2 mb-1">
            <label className="me-auto">
                <input type="checkbox" className="form-check-input me-2"
                    checked={key === "discovery" ? !disableDiscovery : !hiddenSections.includes(key)}
                    onChange={e => configure(key === "discovery" ? { disableDiscovery: !e.target.checked } :
                        { hiddenSections: e.target.checked ? hiddenSections.filter(item => item !== key) : [...hiddenSections, key] })} />
                {t[key]}
            </label>
            <button disabled={!index} className="btn btn-sm btn-outline-secondary" aria-label={t.moveUp + " " + t[key]}
                onClick={() => move(index, -1)}>↑</button>
            <button disabled={index === homeOrder.length - 1} className="btn btn-sm btn-outline-secondary"
                aria-label={t.moveDown + " " + t[key]} onClick={() => move(index, 1)}>↓</button>
        </div>)}
        <div className="row mt-2">
            <label className="col-sm-6 small">{t.showCount}
                <select value={discoveryCount} onChange={e => configure({ discoveryCount: Number(e.target.value) })}
                    className="form-select form-select-sm">
                    {Array.from({ length: 50 }, (_, i) => <option key={i}>{i + 1}</option>)}
                </select>
            </label>
            <label className="col-sm-6 small">{t.animeTitles}
                <select className="form-select form-select-sm" value={japaneseTitles ? "jp" : "en"}
                    onChange={e => configure({ japaneseTitles: e.target.value === "jp" })}>
                    <option value="en">{t.english}</option>
                    <option value="jp">{t.japanese}</option>
                </select>
            </label>
        </div>
    </fieldset>;
}
