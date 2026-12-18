import { useRef, useState } from "react";
import { useMessages } from "../../services/preferences";

export type Move = (id: number, target: number) => void;

export default function MoveTrack({ id, move }: { id: number; move: Move }) {
    const t = useMessages();
    const [expanded, setExpanded] = useState(false);
    const drag = useRef<{ y: number; target?: HTMLElement; moved: boolean }>(null);

    function adjacent(button: HTMLElement, down: boolean) {
        const row = button.closest("li");
        let target = down ? row?.nextElementSibling : row?.previousElementSibling;
        if (!target && row?.closest("[data-windowed]")) {
            const block = row.parentElement?.parentElement;
            const neighbor = down ? block?.nextElementSibling : block?.previousElementSibling;
            target = neighbor?.querySelector(down ? "li[data-track]:first-child" : "li[data-track]:last-child");
        }
        if (target instanceof HTMLElement && target.dataset.track) move(id, Number(target.dataset.track));
    }

    function clear() {
        drag.current?.target?.classList.remove("drop-target");
        drag.current = null;
    }

    return <div className="position-relative">
        <button type="button" className="btn px-1 move-track" title={t.moveSong} aria-label={t.moveSong}
            aria-expanded={expanded} onKeyDown={e => {
                if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                e.stopPropagation();
                e.preventDefault();
                adjacent(e.currentTarget, e.key === "ArrowDown");
            }} onClick={e => { if (!e.detail || !drag.current?.moved) setExpanded(!expanded); }}
            onPointerDown={e => {
                if (!e.isPrimary || e.button !== 0) return;
                clear();
                drag.current = { y: e.clientY, moved: false };
                e.currentTarget.setPointerCapture(e.pointerId);
            }} onPointerMove={e => {
                const state = drag.current;
                if (!state || !e.currentTarget.hasPointerCapture(e.pointerId) || Math.abs(e.clientY - state.y) < 4 && !state.moved) return;
                state.moved = true;
                state.target?.classList.remove("drop-target");
                const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("li[data-track]");
                state.target = row && (row.parentElement === e.currentTarget.closest("li")?.parentElement ||
                    !!row.closest("[data-windowed]") && row.closest("[data-windowed]") === e.currentTarget.closest("[data-windowed]")) ? row : undefined;
                state.target?.classList.add("drop-target");
            }} onPointerCancel={clear} onPointerUp={() => {
                const target = drag.current?.target;
                target?.classList.remove("drop-target");
                if (target && Number(target.dataset.track) !== id) move(id, Number(target.dataset.track));
            }}><i className="bi bi-grip-vertical" /></button>
        {expanded && <div className="d-flex position-absolute top-0 start-100 z-2 bg-body border rounded shadow-sm">
            {[false, true].map(down => <button key={String(down)} className="btn btn-sm" aria-label={down ? t.moveDown : t.moveUp}
                onClick={e => { adjacent(e.currentTarget, down); setExpanded(false); }}>
                <i className={down ? "bi bi-arrow-down" : "bi bi-arrow-up"} />
            </button>)}
        </div>}
    </div>;
}
