import { storageKey } from "./database/storageErrors";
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

function applyConfig() {
    setLanguage(config.language);
    document.documentElement.lang = getMessages().locale;
    applyTheme();
    listeners.forEach(listener => listener());
}

function syncConfig(event: StorageEvent) {
    if (event.key !== "configs" || event.storageArea !== localStorage) return;
    config = initialConfig();
    applyConfig();
}

export function configure(changes: Partial<ConfigData>) {
    const next = { ...config, ...changes };
    const serialized = JSON.stringify(next);
    if (Object.keys(changes).length && JSON.stringify(config) === serialized) return;
    config = next;
    try {
        if (localStorage.getItem("configs") !== serialized) localStorage.setItem("configs", serialized);
    } catch (error) {
        const key = storageKey(error) ?? "storageBlocked";
        window.dispatchEvent(new CustomEvent("playerNotice", { detail: getMessages()[key] }));
    }
    applyConfig();
}

export function subscribe(listener: () => void) {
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
window.addEventListener("storage", syncConfig);
if (import.meta.hot) import.meta.hot.dispose(() => {
    systemTheme.removeEventListener("change", applyTheme);
    window.removeEventListener("storage", syncConfig);
});
