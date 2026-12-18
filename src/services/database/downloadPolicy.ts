export const MiB = 1024 ** 2;
export const defaultDownloadLimit = 500;

export function validDownloadLimit(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value) && value > 0 && Number.isSafeInteger(value * MiB);
}

export async function estimateStorage() {
    try {
        const estimate = await navigator.storage?.estimate?.();
        const usage = estimate?.usage;
        const quota = estimate?.quota;
        if (usage == null || quota == null || !Number.isFinite(usage) || !Number.isFinite(quota)) return;
        return { usage, quota, free: Math.max(0, quota - usage) };
    } catch {
        // The browser can allow IndexedDB while denying access to estimates.
        return;
    }
}

export function summarizeDownloads(keys: readonly unknown[], oldestFirst: number[]) {
    const sizes = new Map<number, number>();
    const automatic = new Set(oldestFirst);
    let manualBytes = 0, automaticBytes = 0;
    for (const key of keys) {
        if (!Array.isArray(key) || key.length !== 2) throw new TypeError("Expected the [size+annSongId] index");
        const [size, id] = key;
        sizes.set(id, size);
        if (automatic.has(id)) automaticBytes += size;
        else manualBytes += size;
    }
    return { sizes, automatic, manualBytes, automaticBytes };
}

// Only automatic entries are replaceable, in the order they were saved.
export function evictionPlan(downloads: ReturnType<typeof summarizeDownloads>, limit: number,
    automaticBytes = 0, spaceNeeded = 0) {
    let needed = Math.max(downloads.automaticBytes + automaticBytes - limit, spaceNeeded);
    const ids: number[] = [];
    for (const id of downloads.automatic) {
        if (needed <= 0) break;
        needed -= downloads.sizes.get(id) ?? 0;
        ids.push(id);
    }
    if (needed > 0) throw new DOMException("Not enough storage", "QuotaExceededError");
    return ids;
}
