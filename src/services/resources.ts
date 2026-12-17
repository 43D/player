import { RequestError, type RequestMessage } from "./infra/RequestError";
import { liveQuery } from "dexie";
import { useEffect, useEffectEvent, useState } from "react";
import { library } from "./database/useDexieDB";
import type { JsonSong } from "./infra/AniSong/iAniSongApi";

interface Result<T> {
    key: unknown;
    data?: T;
    error?: RequestMessage;
}

// A different route must never render the previous request's data, even for one frame.
export function useResource<T>(key: unknown, load: () => Promise<T>, live = false) {
    const [result, setResult] = useState<Result<T>>();
    const [attempt, retry] = useState(0);
    const read = useEffectEvent(load);
    useEffect(() => {
        if (key == null) return;
        let stale = false;
        function next(data: T) {
            if (!stale) setResult({ key, data });
        }
        function error(err: unknown) {
            if (!stale) setResult({ key, error: err instanceof RequestError ? err.key : "loadError" });
        }
        const subscription = live ? liveQuery(() => read()).subscribe({ next, error }) : undefined;
        if (!live) {
            void Promise.resolve().then(async () => {
                if (!stale) next(await read());
            }).catch(error);
        }
        return () => {
            stale = true;
            subscription?.unsubscribe();
        };
    }, [key, live, attempt]);
    const current = Object.is(result?.key, key) ? result : undefined;
    return {
        data: current?.data, error: current?.error,
        loading: key != null && !current,
        retry: () => { setResult(undefined); retry(value => value + 1); },
    };
}

export function useSongs(key: string | null, request: () => Promise<JsonSong[]>) {
    return useResource(key, async () => {
        const songs = await request();
        if (!Array.isArray(songs)) throw new RequestError("invalidList");
        if (songs.length) await library.putSongs(songs);
        return songs;
    });
}
