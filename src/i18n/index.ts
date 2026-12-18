import type { Language } from "../services/settings";
import { en } from "./en.ts";
import { pt } from "./pt.ts";
import { es } from "./es.ts";

export const catalog = { en, pt, es };
export type Messages = typeof en;

// Services also report errors outside React, including during startup.
let messages = en;
export const getMessages = () => messages;
export function setLanguage(language: Language) {
    messages = catalog[language];
}

// Translate only the known labels. Keep numbers and other catalog data intact.
export function seasonText(value: string | undefined, t: Messages) {
    return value?.replace(/^(Winter|Spring|Summer|Fall)\b/i, name => {
        const key = name[0].toUpperCase() + name.slice(1).toLowerCase();
        return t[key as "Winter" | "Spring" | "Summer" | "Fall"];
    });
}

export function songTypeText(value: string, t: Messages) {
    return value?.replace(/^(Opening|Ending|Insert(?: Song)?)\b/, type =>
        type === "Opening" ? t.Opening : type === "Ending" ? t.Ending : t.Insert);
}

export function catalogText(value: string | undefined, t: Messages) {
    if (!value) return value;
    const labels = new Map([
        ["currently airing", t.airing], ["finished airing", t.finished], ["not yet aired", t.upcoming],
        ["movie", t.movie], ["special", t.special], ["prequel", t.prequel], ["sequel", t.sequel],
        ["adaptation", t.adaptation], ["other", t.other],
    ]);
    return labels.get(value.toLowerCase()) ?? value;
}
