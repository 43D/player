import { useEffect, useRef, type ReactNode } from "react";

export default function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
    const element = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const dialog = element.current!;
        dialog.showModal();
        return () => dialog.close();
    }, []);
    return <dialog ref={element} className="bg-body text-body shadow rounded-3 p-4 border" aria-label={title}
        onCancel={event => { event.preventDefault(); close(); }}>
        <div className="d-flex mb-3 align-items-center gap-3">
            <h2 className="h5 m-0 me-auto">{title}</h2>
            <button className="btn-close" aria-label="Close" onClick={close} />
        </div>
        {children}
    </dialog>;
}
