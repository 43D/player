interface Candidate {
    malId: number;
    title: string;
    titleEnglish?: string;
    synonyms?: string[];
    startDate?: string;
    year?: number;
}

const normalize = (name: string) => name.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");

export function matchAnime(results: Candidate[], names: string[], year: string) {
    if (!/^\d{4}$/.test(year)) return;
    const titles = new Set(names.filter(Boolean).map(normalize));
    const ids = new Set<number>();
    for (const entry of results) {
        if (!Number.isSafeInteger(entry.malId) || entry.malId <= 0) continue;
        if ((entry.startDate?.slice(0, 4) || String(entry.year)) !== year) continue;
        if ([entry.title, entry.titleEnglish, ...entry.synonyms ?? []].some(name => name && titles.has(normalize(name)))) {
            ids.add(entry.malId);
        }
    }
    if (ids.size === 1) return [...ids][0];
}
