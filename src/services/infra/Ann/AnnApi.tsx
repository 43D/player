import type { AnimeAnnDataType, iAnnApi } from "./iAnnApi";

export const AnnApi = (): iAnnApi => {
    const getHost = () => {
        if (window.location.hostname.includes("discordsays.com"))
            return 'https://' + window.location.hostname + "/ann";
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

        const releaseDateText = (animeInfomation.querySelector('anime > info[type="Vintage"]') as Element).textContent;
        const nameAnime = ((animeInfomation.querySelector('anime') as Element).getAttribute("name")) as string;
        let titles = Array.from(animeInfomation.querySelectorAll('info[type="Main title"], info[type="Alternative title"]')).map(el => el.textContent) as string[];
        const year = (releaseDateText) ? releaseDateText.split("-")[0] : "1900";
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

    const fetchApi = async (url: string, requestOptions: RequestInit) => {
        const response = await fetch(url, requestOptions);
        if (!response.ok)
            throw new Error('Erro na solicitação');

        const resultText = await response.text();
        const result = new DOMParser().parseFromString(resultText, 'application/xml');
        return convertXmlToJson(result);
    };

    const getAnimeData = (idAnime: number) => {
        const myHeaders = new Headers();
        const requestOptions: RequestInit = {
            method: "GET",
            headers: myHeaders,
            redirect: "follow"
        };
        return fetchApi(`${getHost()}?anime=${idAnime}`, requestOptions);
    };

    return {
        getAnimeData
    }
}

export default AnnApi;