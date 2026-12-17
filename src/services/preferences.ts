import { getMessages, setLanguage } from "../i18n";
import { useState, useSyncExternalStore } from "react";
import { readConfig, type ConfigData, type Filters } from "./settings";

function initialConfig() {
    const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
    try {
        return readConfig(localStorage.getItem("configs"), localStorage.getItem("config"), preferred);
    } catch {
        return readConfig(null, null, preferred);
    }
}

let config = initialConfig();
const listeners = new Set<() => void>();
const systemTheme = matchMedia("(prefers-color-scheme: dark)");

function applyTheme() {
    const theme = config.theme === "system" ? (systemTheme.matches ? "dark" : "light") : config.theme;
    document.documentElement.dataset.bsTheme = theme;
    document.documentElement.dataset.accent = config.accent;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#212529" : "#ffffff");
}

export function configure(changes: Partial<ConfigData>) {
    config = { ...config, ...changes };
    try {
        localStorage.setItem("configs", JSON.stringify(config));
    } catch {
        // Storage may be disabled or full. Keep settings for the current session.
    }
    setLanguage(config.language);
    document.documentElement.lang = getMessages().locale;
    applyTheme();
    listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export const getConfig = () => config;
export const useMessages = () => useSyncExternalStore(subscribe, getMessages);
export const useConfig = () => useSyncExternalStore(subscribe, getConfig);

// Page choices are temporary. Changing a default also updates the open page.
export function usePageFilter<K extends keyof Filters>(page: K) {
    const initial = useConfig().filters[page];
    const [choice, setChoice] = useState({ initial, value: initial });
    if (choice.initial !== initial) setChoice({ initial, value: initial });
    return [choice.value, (value: Filters[K]) => setChoice({ initial, value })] as const;
}

configure({});
systemTheme.addEventListener("change", applyTheme);
if (import.meta.hot) import.meta.hot.dispose(() => systemTheme.removeEventListener("change", applyTheme));
