import { storageKey } from "./database/storageErrors";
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
export function useResource<T>(key: unknown, load: (signal: AbortSignal) => Promise<T>, live = false) {
    const [result, setResult] = useState<Result<T>>();
    const [attempt, retry] = useState(0);
    const read = useEffectEvent(load);
    useEffect(() => {
        if (key == null) return;
        const controller = new AbortController();
        const { signal } = controller;
        function next(data: T) {
            if (!signal.aborted) setResult({ key, data });
        }
        function error(err: unknown) {
            if (!signal.aborted) setResult({ key, error: err instanceof RequestError ? err.key : storageKey(err) ?? "loadError" });
        }
        if (live && !window.indexedDB) {
            error(new RequestError("storageBlocked"));
            return;
        }
        const subscription = live ? liveQuery(() => read(signal)).subscribe({ next, error }) : undefined;
        if (!live) {
            void Promise.resolve().then(async () => {
                if (!signal.aborted) next(await read(signal));
            }).catch(error);
        }
        return () => {
            controller.abort();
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

export function useSongs(key: string | null, request: (signal: AbortSignal) => Promise<JsonSong[]>) {
    return useResource(key, async signal => {
        const songs = await request(signal);
        signal.throwIfAborted();
        if (!Array.isArray(songs)) throw new RequestError("invalidList");
        if (songs.length) await library.putSongs(songs, signal);
        return songs;
    });
}
