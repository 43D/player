import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.scss";
import "bootstrap/js/dist/dropdown";
import "bootstrap/js/dist/collapse";
import "./services/preferences";
import App from "./App";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <App />
    </StrictMode>
);
