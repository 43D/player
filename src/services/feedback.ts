export function notify(message: string) {
    window.dispatchEvent(new CustomEvent("playerNotice", { detail: message }));
}

export async function copyLink(url: string) {
    try {
        await navigator.clipboard.writeText(url);
        notify("Link copied.");
    } catch {
        window.prompt("Copy this link", url);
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
