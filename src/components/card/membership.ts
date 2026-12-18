import { createContext } from "react";
import type { PlaylistType } from "../../services/database/DexieDB";

export const Membership = createContext({
    lists: [] as PlaylistType[], inPlaylist: new Set<number>(), inQueue: new Set<number>(), favorites: new Set<number>(),
    downloaded: new Set<number>(),
});

export type Selection = { ids: Set<number>; toggle: (id: number) => void };
