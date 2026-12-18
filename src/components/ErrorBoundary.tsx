import { Component, type PropsWithChildren } from "react";
import { getMessages } from "../i18n";

export default class ErrorBoundary extends Component<PropsWithChildren> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        if (!this.state.failed) return this.props.children;
        const t = getMessages();
        return <main className="container py-5">
            <p role="alert">{t.renderError}</p>
            <button type="button" className="btn btn-primary" onClick={() => location.reload()}>{t.reloadPage}</button>
        </main>;
    }
}
