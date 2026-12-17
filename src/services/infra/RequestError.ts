// Store a key so an open error message follows changes to the UI language.
export type RequestMessage = "databaseDown" | "invalidList" | "animeUnavailable" | "annNetwork"
    | "annDown" | "annInvalid" | "jikanDown" | "loadError";

export class RequestError extends Error {
    readonly key: RequestMessage;

    constructor(key: RequestMessage) {
        super(key);
        this.key = key;
    }
}
