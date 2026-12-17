import { getMessages } from "../i18n/index.ts";
export function notify(message: string) {
    window.dispatchEvent(new CustomEvent("playerNotice", { detail: message }));
}

export async function copyLink(url: string) {
    try {
        await navigator.clipboard.writeText(url);
        notify(getMessages().copied);
    } catch {
        window.prompt(getMessages().copyLink, url);
    }
}

export async function sharePage(title: string) {
    const url = location.href;
    if (navigator.share) {
        try {
            await navigator.share({ title: "Anime Song Player · " + title, text: title, url });
            return;
        } catch (error) {
            if (error instanceof Error && error.name === "AbortError") return;
        }
    }
    await copyLink(url);
}
