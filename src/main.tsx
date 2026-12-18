import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.scss";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./styles/index.css";
import "bootstrap/js/dist/dropdown";
import "bootstrap/js/dist/collapse";
import "./services/preferences";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <ErrorBoundary>
            <App />
        </ErrorBoundary>
    </StrictMode>
);
