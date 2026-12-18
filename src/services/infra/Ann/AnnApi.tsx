import { RequestError } from "../RequestError";
import type { AnimeAnnDataType, iAnnApi } from "./iAnnApi";

const pending = new Map<number, Promise<AnimeAnnDataType>>();

export const AnnApi = (signal?: AbortSignal): iAnnApi => {
    const getHost = () => {
        if (window.location.hostname.includes("discordsays.com"))
            return 'https://' + window.location.hostname + "/ann";
        if (import.meta.env.DEV) return import.meta.env.BASE_URL + "ann-api";
        return 'https://cdn.animenewsnetwork.com/encyclopedia/api.xml';
    };

    const convertXmlToJson = (animeInfomation: Document): AnimeAnnDataType => {
        const getByString = (parse: string) => {
            if (animeInfomation) {
                const selector = animeInfomation.querySelector(parse);
                const text = (selector?.textContent) ? selector.textContent : "";
                return text;
            }
            return "";
        };

        const getByAttributeString = (parse: string, attribute: string) => {
            if (animeInfomation) {
                const selector = animeInfomation.querySelector(parse);
                const text = (selector?.getAttribute(attribute)) ? String(selector.getAttribute(attribute)) : "";
                return text;
            }
            return "";
        };

        if (!animeInfomation.querySelector("anime")) throw new RequestError("animeUnavailable");
        const releaseDateText = getByString('anime > info[type="Vintage"]');
        const nameAnime = getByAttributeString("anime", "name");
        const titles = Array.from(animeInfomation.querySelectorAll('info[type="Main title"], info[type="Alternative title"]')).map(el => el.textContent || "");
        const year = releaseDateText?.match(/\d{4}/)?.[0] || "";
        const pictureNodes = animeInfomation.querySelectorAll('anime > info[type="Picture"] > img');
        let maxResolution = 0;
        let image_cover = '';
        pictureNodes.forEach((node) => {
            const width = parseInt(node.getAttribute('width') as string);
            const height = parseInt(node.getAttribute('height') as string);
            const resolution = width * height;
            if (resolution > maxResolution) {
                maxResolution = resolution;
                image_cover = node.getAttribute('src') as string;
            }
        });
        const relatedData = Array.from(animeInfomation.querySelectorAll("related-next"))
            .map(selector => ({
                id: selector.getAttribute('id') || '',
                type: selector.getAttribute('rel') || '',
                name: ''
            }));
        const relatedDataPrev = Array.from(animeInfomation.querySelectorAll("related-prev"))
            .map(selector => ({
                id: selector.getAttribute('id') || '',
                type: selector.getAttribute('rel') || '',
                name: ''
            }));

        const links = Array.from(animeInfomation.querySelectorAll('anime > info[type="Official website"]'))
            .map((node) => ({
                url: node.getAttribute('href') as string,
                name: node.textContent as string
            }));

        const studios = [] as string[];
        Array.from(animeInfomation.querySelectorAll('anime > credit')).forEach((node) => {
            if (node.querySelector("task")?.textContent?.includes("Animation Production"))
                studios.push(node.querySelector("company")?.textContent as string);
        });

        const obj = {
            name: nameAnime,
            mainName: getByString('anime > info[type="Main title"]'),
            scoreReviewer: getByAttributeString('anime > ratings', 'nb_votes'),
            score: getByAttributeString('anime > ratings', 'weighted_score'),
            id: getByAttributeString('anime', 'id'),
            vintage: getByString('anime > info[type="Vintage"]'),
            synopsis: getByString('anime > info[type="Plot Summary"]'),
            type: getByAttributeString('anime', 'type'),
            episodes: getByString('anime > info[type="Number of episodes"]'),
            related: {
                next: relatedData,
                prev: relatedDataPrev
            },
            titles: titles,
            year,
            image_cover,
            links,
            studios,
        };
        return obj;
    };

    async function request(ids: number[], field: "anime" | "title") {
        const params = new URLSearchParams();
        for (const id of ids) params.append(field, String(id));
        const url = getHost() + "?" + params;
        let response: Response;
        try {
            response = await fetch(url, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000) });
        } catch {
            throw new RequestError("annNetwork");
        }
        if (!response.ok) throw new RequestError("annDown");
        const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
        if (xml.documentElement.localName !== "ann") throw new RequestError("annInvalid");
        return xml;
    }

    async function getRelatedTitles(ids: number[]) {
        const names = new Map<string, { name: string; manga: boolean }>();
        for (let start = 0; start < ids.length; start += 20) {
            const result = await request(ids.slice(start, start + 20), "title");
            result.querySelectorAll("ann > anime, ann > manga").forEach(entry => {
                const id = entry.getAttribute("id");
                const name = entry.getAttribute("name");
                if (id && name) names.set(id, { name, manga: entry.localName === "manga" });
            });
        }
        return names;
    }

    return {
        getRelatedTitles,
        getAnimeData(id) {
            if (signal) return request([id], "anime").then(convertXmlToJson);
            const cached = pending.get(id);
            if (cached) return cached;
            const result = request([id], "anime").then(convertXmlToJson).finally(() => pending.delete(id));
            pending.set(id, result);
            return result;
        },
    };
};

export default AnnApi;
