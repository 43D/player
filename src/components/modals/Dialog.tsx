import { useMessages } from "../../services/preferences";
import { useEffectEvent, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Modal from "bootstrap/js/dist/modal";

export default function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
    const t = useMessages();
    const element = useRef<HTMLDivElement>(null);
    const onHidden = useEffectEvent(close);
    useLayoutEffect(() => {
        const node = element.current!;
        const opener = document.activeElement;
        const modal = new Modal(node);
        const hidden = () => onHidden();
        node.addEventListener("hidden.bs.modal", hidden);
        modal.show();
        node.querySelector<HTMLElement>("input:not([type=file]), select")?.focus();
        return () => {
            node.removeEventListener("hidden.bs.modal", hidden);
            modal.hide();
            modal.dispose();
            if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
        };
    }, []);
    return createPortal(<div ref={element} className="modal" tabIndex={-1} aria-label={title}>
        <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content">
                <div className="modal-header">
                    <h2 className="modal-title h5">{title}</h2>
                    <button type="button" className="btn-close" aria-label={t.close} onClick={close} />
                </div>
                <div className="modal-body">{children}</div>
            </div>
        </div>
    </div>, document.body);
}
