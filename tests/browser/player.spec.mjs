import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const songs = ["Moon", "Amber", "Blue"].map((songName, i) => ({
    annId: 13, annSongId: i + 1, songName, songLength: 30, songType: "Opening",
    songArtist: "Singer", artists: [{ id: 1, names: ["Singer"], members: [] }],
    composers: [], arrangers: [], animeENName: "Example", animeJPName: "Example",
    animeVintage: "Winter 2025", animeType: "TV", linked_ids: {},
    MQ: null, HQ: null, audio: `track${i + 1}.mp3`,
}));

// 30 seconds of 8-bit PCM silence. Handle range requests from the media element.
function audio(route) {
    const wav = Buffer.alloc(44 + 8000 * 30, 128);
    wav.write("RIFF");
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(wav.length - 44, 40);
    const offset = Number(route.request().headers().range?.match(/bytes=(\d+)/)?.[1] ?? 0);
    return route.fulfill({ status: 206, contentType: "audio/wav", body: wav.subarray(offset),
        headers: { "Accept-Ranges": "bytes", "Content-Range": `bytes ${offset}-${wav.length - 1}/${wav.length}` } });
}

test.beforeEach(async ({ context }) => {
    await context.route("https://anisongdb.com/api/**", route => route.fulfill({ json: songs }));
    await context.route("https://cdn.animenewsnetwork.com/**", route =>
        route.fulfill({ contentType: "application/xml", body: "<ann/>" }));
    await context.route("https://*.animemusicquiz.com/**", audio);
});

const button = (root, name) => root.getByRole("button", { name, exact: true });

async function create(page, action, name) {
    await button(page, action).first().click();
    const form = page.locator("#playlist-create");
    if (name) await form.locator("input").first().fill(name);
    await button(form, "Create").click();
    await expect(form).toHaveCount(0);
}

test("first playlist and language changes reach a second tab", async ({ page, context }) => {
    const other = await context.newPage();
    await other.goto("#/playlist");
    await expect(button(other, "Create your first playlist")).toBeEnabled();
    await page.goto("#/playlist");
    await create(page, "Create your first playlist", "Shared");
    await expect(other.getByRole("heading", { name: "Shared" })).toBeVisible();
    await button(page, "Settings").click();
    await page.locator("#language").selectOption("pt");
    await expect(other.locator("html")).toHaveAttribute("lang", /^pt/);
});

test("season changes keep Share visible and request only the final choice", async ({ page }) => {
    const calls = [];
    page.on("request", request => {
        if (request.url().endsWith("/season_request")) calls.push(request.postDataJSON().season);
    });
    await page.goto("#/season/2025/Winter");
    await expect(page.locator("main .play-now")).toHaveCount(3);
    await page.locator("#inputSeason").selectOption("Spring");
    const share = button(page.locator("main"), "Share");
    await expect(share).toBeDisabled();
    await page.locator("#inputSeason").selectOption("Summer");
    await expect(share).toBeEnabled();
    await expect(page.locator("main .play-now")).toHaveCount(3);
    expect(calls).toEqual(["Winter 2025", "Summer 2025"]);
});

test("play, reorder, save the queue, undo clearing and add a track", async ({ page }) => {
    await page.goto("#/search/Example");
    await button(page, "Play all").first().click();
    await expect.poll(() => page.locator("audio").evaluate(el => el.currentTime)).toBeGreaterThan(0);
    await page.locator("#btn-list-collapse").click();
    const tracks = page.locator("ol [data-track]");
    await tracks.first().locator(".move-track").press("ArrowDown");
    await expect(tracks.first()).toContainText("Amber");
    await create(page, "Save as playlist", "From queue");
    await button(page, "Clear queue").click();
    await button(page, "Undo").click();
    await expect(tracks).toHaveCount(3);
    await button(tracks.first(), "Add to playlist").click();
    await create(page, "Create playlist", "Single");
    await button(page, "Close queue").click();
    await page.goto("#/playlist/1");
    await expect(page.locator("main .play-now")).toHaveCount(3);
    await expect(page.locator("main [data-track]").first()).toContainText("Amber");
    await page.goto("#/playlist/2");
    await expect(page.locator("main .play-now")).toHaveCount(1);
});

test("restore history, sort Recap and export the visible order", async ({ page }) => {
    await page.goto("#/playlist");
    await button(page, "Settings").click();
    const archive = { format: "ASP-1", full: true, songs, playlists: [], queue: [],
        config: { language: "en" }, listenedPlaylist: [], listened: [1, 1, 3, 2].map((id_rel, i) => ({
            id_rel, date: `2025-01-0${i + 1}T12:00:00Z`, seconds: 15,
        })) };
    page.once("dialog", dialog => dialog.accept());
    const reload = page.waitForEvent("load");
    await page.locator("#configsModal input[type=file]").setInputFiles({
        name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(archive)),
    });
    await reload;
    await page.goto("#/recap");
    await page.getByLabel("Recap year").fill("2025");
    await expect(page.locator(".recap-stats dd").first()).toHaveText("4");
    await button(page, "Song name").click();
    await create(page, "Create playlist");
    await button(page, "Settings").click();
    const download = page.waitForEvent("download");
    await button(page, "Back up all data").click();
    const result = JSON.parse(await readFile(await (await download).path(), "utf8"));
    expect(result.playlists[0].songsCollections).toEqual([2, 3, 1]);
    expect(result.listened).toHaveLength(4);
});

test("installed worker reopens local playlists offline", async ({ page, context }) => {
    await page.goto("#/playlist");
    await create(page, "Create your first playlist", "Local");
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.unrouteAll();
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Local" })).toBeVisible();
    await expect(page.getByText(/Offline ·/)).toBeVisible();
});

test("lost connectivity while playing can be retried when online", async ({ page, context }) => {
    await page.goto("#/search/Example");
    await button(page, "Play all").first().click();
    const audioTime = () => page.locator("audio").evaluate(el => el.currentTime);
    await expect.poll(audioTime).toBeGreaterThan(0);
    const offline = route => route.abort("internetdisconnected");
    await page.route("https://*.animemusicquiz.com/**", offline);
    await context.setOffline(true);
    await page.locator("#btn-next").click();
    await expect(page.getByText(/Press Play to retry/)).toBeVisible();
    await context.setOffline(false);
    await page.unroute("https://*.animemusicquiz.com/**", offline);
    await page.locator("#btn-play").click();
    await expect.poll(audioTime).toBeGreaterThan(0);
    await expect(page.getByText(/Press Play to retry/)).toHaveCount(0);
});

test("legacy import keeps the selected track and resolves name conflicts only once", async ({ page }) => {
    await page.goto("#/playlist");
    await create(page, "Create your first playlist", "Mix");
    // The old primary key is unrelated to the annSongId stored in playlists.
    await page.evaluate(data => new Promise((resolve, reject) => {
        const request = indexedDB.open("SuperPlayer", 10);
        request.onupgradeneeded = () => {
            const db = request.result;
            const oldSongs = db.createObjectStore("songs", { keyPath: "id", autoIncrement: true });
            oldSongs.createIndex("annSongId", "annSongId", { unique: true });
            data.forEach(song => oldSongs.add({ ...song, id: song.annSongId + 100 }));
            const lists = db.createObjectStore("playlists", { keyPath: "id", autoIncrement: true });
            lists.add({ title: "Mix", songsCollections: [3, 1, 2] });
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            request.result.close();
            localStorage.setItem("queue", JSON.stringify(["2", "3", "1"]));
            localStorage.setItem("config", JSON.stringify({ playNowId: "3" }));
            resolve();
        };
    }), songs);
    page.on("dialog", dialog => dialog.message().startsWith("Reload") ? dialog.dismiss() : dialog.accept());
    await button(page, "Settings").click();
    const status = page.locator("#configsModal fieldset [role=status]");
    for (const count of [1, 0]) {
        await button(page, "Import from SuperPlayer").click();
        await expect(status).toContainText("Imported playlists " + count);
    }
    const download = page.waitForEvent("download");
    await button(page, "Back up all data").click();
    const archive = JSON.parse(await readFile(await (await download).path(), "utf8"));
    expect(archive.playlists.map(list => list.title)).toEqual(["Mix", "Mix (2)"]);
    expect(archive.playlists[1].songsCollections).toEqual([3, 1, 2]);
    expect(archive.queue).toEqual([2, 3, 1]);
    expect(archive.config.lastPlayedSongId).toBe(3);
});

test("reordered Home sections keep their spacing and show the personal ranking", async ({ page }) => {
    await page.goto("#/playlist");
    await create(page, "Create your first playlist", "Home playlist");
    await page.goto("#/");
    await button(page, "Settings").click();
    await button(page, "Move up My playlists").click();
    await page.locator("#configsModal .btn-close").click();
    await expect(page.locator("#configsModal")).toBeHidden();
    await expect(page.locator("main .playlist-grid")).toBeVisible();
    await expect(page.locator("#home-recap")).toHaveText(/^Your 10 most played songs of \d{4}$/);
    for (const width of [360, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        const sections = page.locator("main .vstack > section");
        await expect(sections.first()).toContainText("Home playlist");
        const gaps = await sections.evaluateAll(nodes => nodes.slice(1).map((node, index) =>
            node.getBoundingClientRect().top - nodes[index].getBoundingClientRect().bottom));
        expect(gaps).toHaveLength(2);
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(20);
    }
});

test("player controls stay round and anime visibility can override the mobile default", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("#/search/Example");
    await button(page, "Play all").first().click();
    await expect(page.locator(".track-title")).toHaveText("Moon");
    await expect(page.locator(".track-artist")).toHaveText("Singer");
    const anime = page.locator(".track-anime");
    await expect(anime).toBeHidden();
    for (const width of [320, 360, 390, 412, 768, 1280]) {
        await page.setViewportSize({ width, height: 780 });
        const circles = page.locator(".player-buttons .rounded-circle");
        await expect(circles).toHaveCount(6);
        expect(await circles.evaluateAll(nodes => nodes.every(node => {
            const { width, height } = node.getBoundingClientRect();
            return Math.abs(width - height) < 0.01 && width >= 34;
        }))).toBe(true);
        expect(await page.locator("footer").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        await expect(anime).toBeVisible({ visible: width >= 768 });
    }
    await expect(anime).toHaveText("Example");
    async function setDisplay(mode) {
        await button(page, "Settings").click();
        await page.getByLabel("Anime title in the player").selectOption(mode);
        await page.locator("#configsModal .btn-close").click();
        await expect(page.locator("#configsModal")).toBeHidden();
    }
    await setDisplay("never");
    await expect(anime).toBeHidden();
    await page.setViewportSize({ width: 360, height: 780 });
    await setDisplay("always");
    await page.reload();
    await expect(anime).toBeVisible();
    await page.locator("#btn-volume").click();
    await page.locator("#volume").press("End");
    const percent = page.locator("#menu-volume small");
    await expect(percent).toHaveText("100%");
    expect(await percent.evaluate(el => el.offsetHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1)).toBe(true);
});
