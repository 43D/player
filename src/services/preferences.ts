import { useSyncExternalStore } from "react";
import { readConfig, type ConfigData } from "./settings";

function initialConfig() {
    try {
        return readConfig(localStorage.getItem("configs"), localStorage.getItem("config"));
    } catch {
        return readConfig(null, null);
    }
}

let config = initialConfig();
const listeners = new Set<() => void>();
const systemTheme = matchMedia("(prefers-color-scheme: dark)");

function applyTheme() {
    const theme = config.theme === "system" ? (systemTheme.matches ? "dark" : "light") : config.theme;
    document.documentElement.dataset.bsTheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#212529" : "#ffffff");
}

export function configure(changes: Partial<ConfigData>) {
    config = { ...config, ...changes };
    try {
        localStorage.setItem("configs", JSON.stringify(config));
    } catch {
        // Storage may be disabled or full. Keep settings for the current session.
    }
    applyTheme();
    listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export const getConfig = () => config;
export const useConfig = () => useSyncExternalStore(subscribe, getConfig);

configure({});
systemTheme.addEventListener("change", applyTheme);
if (import.meta.hot) import.meta.hot.dispose(() => systemTheme.removeEventListener("change", applyTheme));
