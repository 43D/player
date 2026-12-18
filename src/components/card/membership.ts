import { createContext } from "react";
import type { PlaylistType } from "../../services/database/DexieDB";
import type { summarizeDownloads } from "../../services/database/downloadPolicy";

export const Membership = createContext({
    lists: [] as PlaylistType[], inPlaylist: new Set<number>(), inQueue: new Set<number>(), favorites: new Set<number>(),
    downloads: undefined as ReturnType<typeof summarizeDownloads> | undefined,
});

export type Selection = { ids: Set<number>; toggle: (id: number) => void };
