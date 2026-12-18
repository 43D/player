import { getMessages } from "../../i18n/index.ts";

export function storageKey(error: unknown) {
    const name = error instanceof Error ? error.name + " " + error.message : String(error);
    if (/QuotaExceeded|quota exceeded|disk full/i.test(name)) return "storageFull";
    if (/MissingAPIError|OpenFailedError|DatabaseClosedError|InvalidStateError|SecurityError|IndexedDB API missing/i.test(name)) return "storageBlocked";
}

export function explain(error: unknown, fallback: string) {
    const key = storageKey(error);
    if (key) return getMessages()[key];
    return error instanceof Error ? error.message : fallback;
}
