import { matchAnime } from "./match";
import { RequestError } from "../RequestError";
import type { iJikanApi } from "./iJikanApi";

export const JikanApi = (signal?: AbortSignal): iJikanApi => {
    const getHost = () => {
        if (window.location.hostname.includes("discordsays.com"))
            return 'https://' + window.location.hostname + "/jikan";
        return 'https://jikan.lucashdo.com/v1';
    };

    const fetchApi = async (url: string, requestOptions: RequestInit) => {
        const response = await fetch(url, { ...requestOptions, signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000) });
        if (response.status === 429) throw new RequestError("rateLimit");
        if (!response.ok)
            throw new RequestError("jikanDown");

        const resultText = await response.text();
        const result = JSON.parse(resultText);
        return result;
    };

    const get = (url: string) => {
        const myHeaders = new Headers();
        const requestOptions: RequestInit = {
            method: "GET",
            headers: myHeaders,
            redirect: "follow"
        };
        return fetchApi(`${getHost()}${url}`, requestOptions);
    };

    const getAnimeData = (mal_id: number) => get(`/anime/${mal_id}`);

    const getAnimeStatistics = (mal_id: number) => get(`/anime/${mal_id}/statistics`);

    const getAnimePictures = (mal_id: number) => get(`/anime/${mal_id}/pictures`);

    return {
        async findAnime(names, year) {
            const result = await get("/anime?q=" + encodeURIComponent(names[0]));
            return matchAnime(result.data ?? [], names, year);
        },
        getAnimeData,
        getAnimeStatistics,
        getAnimePictures
    }
}

export default JikanApi;
