import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const songs = ["Moon", "Amber", "Blue"].map((songName, i) => ({
    annId: 13, annSongId: i + 1, songName, songLength: 30, songType: "Opening",
    songArtist: "Singer", artists: [{ id: 1, names: ["Singer"], members: [] }],
    composers: [], arrangers: [], animeENName: "Example", animeJPName: "Example",
    animeVintage: "Winter 2025", animeType: "TV", linked_ids: {},
    MQ: null, HQ: null, audio: `track${i + 1}.mp3`,
}));

function silence(seconds) {
    const wav = Buffer.alloc(44 + 8000 * seconds, 128);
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
    return wav;
}

// 30 seconds of 8-bit PCM silence. Handle range requests from the media element.
function audio(route) {
    const wav = silence(30);
    if (!route.request().headers().range) return route.fulfill({ status: 200, contentType: "audio/wav", body: wav,
        headers: { "Accept-Ranges": "bytes", "Access-Control-Allow-Origin": "*" } });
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

test("Space controls playback after clicking a button and preserves native keyboard activation", async ({ page }) => {
    await page.goto("#/search/Example");
    const audio = page.locator("audio");
    const next = page.locator("#btn-next");
    await button(page, "Play all").first().click();
    await expect(audio).toHaveJSProperty("paused", false);
    await next.click();
    await expect(page.locator(".track-title")).toHaveText("Amber");
    await expect(audio).toHaveJSProperty("paused", false);
    await expect(next).toBeFocused();
    await page.keyboard.down("Space");
    await page.keyboard.down("Space");
    await page.keyboard.up("Space");
    await expect(audio).toHaveJSProperty("paused", true);
    await expect(page.locator(".track-title")).toHaveText("Amber");
    await expect(next).toBeFocused();
    await page.keyboard.press("Space");
    await expect(audio).toHaveJSProperty("paused", false);
    await page.keyboard.press("Tab");
    await expect(page.locator("#btn-more")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(next).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.locator(".track-title")).toHaveText("Blue");
    await expect(audio).toHaveJSProperty("paused", false);

    await page.locator("#btn-list-collapse").click();
    await page.keyboard.press("Space");
    await expect(audio).toHaveJSProperty("paused", true);
    await expect(page.locator("#btn-list-collapse")).toHaveAttribute("aria-pressed", "true");
    const input = page.getByLabel("Search queue");
    await input.press("Space");
    await expect(input).toHaveValue(" ");
    await button(page, "Settings").click();
    await expect(page.locator("#configsModal")).toBeFocused();
    const toggle = page.locator("#switch-private");
    await toggle.press("Space");
    await expect(toggle).toBeChecked();
    await expect(audio).toHaveJSProperty("paused", true);
});

test("Portuguese playback menus fit the screen and keep the timer label intact", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "languages", { value: ["pt-BR"] }));
    await page.goto("#/search/Example");
    await button(page, "Reproduzir Moon").click();
    await expect(page.locator(".track-title")).toHaveText("Moon");
    for (const width of [320, 360, 1280]) {
        await page.setViewportSize({ width, height: 680 });
        await page.locator("#btn-more").click();
        const menu = page.locator("#menu-more");
        await expect(menu).toBeVisible();
        const timer = menu.getByLabel("Temporizador");
        await timer.selectOption("-1");
        await expect(timer).toHaveValue("-1");
        await expect(menu.getByText("Temporizador", { exact: true })).toBeVisible();
        expect(await menu.evaluate(el => {
            const rect = el.getBoundingClientRect();
            const label = el.querySelector(".sleep-timer span");
            return rect.left >= 0 && rect.right <= innerWidth && el.scrollWidth <= el.clientWidth &&
                label.offsetHeight <= parseFloat(getComputedStyle(label).lineHeight) + 1;
        })).toBe(true);
        await page.locator("#btn-more").click();
    }
});

test("settings group all controls in two desktop columns and stack on mobile", async ({ page }) => {
    await page.goto("#/playlist");
    await button(page, "Settings").click();
    const modal = page.locator("#configsModal");
    await modal.locator("#language").selectOption("pt");
    const groups = modal.locator(".settings-group");
    await expect(groups.locator("h3")).toHaveText(["Aparência e idioma", "Reprodução", "Seções da página inicial",
        "Filtros padrão", "Mídias offline", "Dados e backups"]);
    await expect(modal.getByRole("switch")).toHaveCount(6);
    await expect(modal.locator("[id^=default-]")).toHaveCount(7);
    await expect(modal.getByRole("switch", { name: "Baixar áudio automaticamente ao reproduzir músicas ou vídeos", exact: true })).toBeVisible();
    await expect(modal.locator("input[type=file]")).toBeVisible();
    await expect(button(modal, "Apagar todos os dados")).toBeEnabled();
    expect(await modal.locator(".modal-dialog").evaluate(el => el.clientWidth)).toBeGreaterThan(800);
    expect(await groups.evaluateAll(nodes => nodes[0].offsetTop === nodes[1].offsetTop)).toBe(true);
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await groups.evaluateAll(nodes => nodes.every((el, index) =>
        (!index || el.offsetTop > nodes[index - 1].offsetTop) && el.scrollWidth <= el.clientWidth))).toBe(true);
    await modal.locator("#default-anime").selectOption("All");
    await button(modal, "Restaurar filtros").click();
    await expect(modal.locator("#default-anime")).toHaveValue("Type");
    await modal.locator("#clear-category").selectOption("downloads");
    await expect(modal.getByText("Todos os downloads, incluindo os protegidos")).toBeVisible();
    await modal.locator("#language").selectOption("es");
    await expect(groups.first().locator("h3")).toHaveText("Apariencia e idioma");
    expect(await modal.locator(".modal-body").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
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
    await page.waitForFunction(() => !navigator.onLine);
    await page.locator("#btn-next").click();
    await expect(page.locator(".track-title")).toHaveText("Amber");
    await expect(page.getByText(/Press Play to retry/)).toBeVisible();
    await page.unroute("https://*.animemusicquiz.com/**", offline);
    await context.setOffline(false);
    await page.waitForFunction(() => navigator.onLine);
    const response = page.waitForResponse(r => r.url().endsWith("/track2.mp3") && r.ok());
    const playing = page.locator("audio").evaluate(el => new Promise(resolve =>
        el.addEventListener("playing", () => resolve(el.currentSrc), { once: true })));
    await page.locator("#btn-play").click();
    await response;
    expect(await playing).toContain("/track2.mp3");
    await expect.poll(audioTime, { timeout: 10000 }).toBeGreaterThan(0);
    await expect(page.locator(".track-title")).toHaveText("Amber");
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

test("playlist counts and actions align across each row on Home and Playlists", async ({ page }) => {
    const tracks = Array.from({ length: 30 }, (_, i) => ({ ...songs[0], annSongId: i + 1 }));
    const lists = [
        { id: 1, title: "Mix", thumbnail: "", songsCollections: tracks.map(song => song.annSongId) },
        { id: 2, title: "A very long playlist title that will be truncated", category: "Rock", thumbnail: "", songsCollections: [1] },
    ];
    await restore(page, [], lists, tracks, { language: "pt", homeOrder: ["myPlaylists"] });
    for (const path of ["#/playlist", "#/"]) {
        await page.goto(path);
        const cards = page.locator(".playlist-grid article");
        await expect(cards).toHaveCount(2);
        await expect(cards.locator(".playlist-counts")).toContainText([/música/, /música/]);
        for (const width of [360, 480, 732, 1280]) {
            await page.setViewportSize({ width, height: 800 });
            const [a, b] = await cards.evaluateAll(nodes => nodes.map(card =>
                [".playlist-counts", ".btn-accent", "a.btn"].map(selector => card.querySelector(selector).getBoundingClientRect().top)));
            for (let i = 0; i < a.length; i++) expect(Math.abs(a[i] - b[i])).toBeLessThan(1);
        }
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

async function records(page, store) {
    return page.evaluate(name => new Promise((resolve, reject) => {
        const open = indexedDB.open("ASP");
        open.onsuccess = () => {
            const db = open.result;
            const read = db.transaction(name).objectStore(name).getAll();
            read.onsuccess = () => { resolve(read.result); db.close(); };
            read.onerror = () => reject(read.error);
        };
    }), store);
}

async function compareHistory(page) {
    const rows = await records(page, "listened");
    const days = (await records(page, "daily")).filter(day => !day.day.startsWith("!"));
    expect(days.reduce((sum, day) => sum + day.count, 0)).toBe(rows.length);
    for (const id of new Set(rows.map(row => row.id_rel))) {
        const all = rows.filter(row => row.id_rel === id);
        const summaries = days.flatMap(day => day.songs[id] ?? []);
        expect(summaries.reduce((n, day) => n + day.count, 0)).toBe(all.length);
        expect(summaries.reduce((n, day) => n + day.measured, 0))
            .toBeCloseTo(all.reduce((n, row) => n + (row.seconds ?? 0), 0));
        expect(summaries.reduce((n, day) => n + day.estimated, 0)).toBe(all.filter(row => row.seconds == null).length);
    }
}

async function restore(page, history, lists = [], tracks = songs, config = {}) {
    await page.goto("#/playlist");
    await button(page, "Settings").click();
    const data = { format: "ASP-1", full: true, songs: tracks, playlists: lists, queue: [],
        config: { language: "en", ...config }, listenedPlaylist: [], listened: history };
    page.once("dialog", dialog => dialog.accept());
    const reload = page.waitForEvent("load");
    await page.locator("#configsModal input[type=file]").setInputFiles({
        name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)),
    });
    await reload;
}

test("queue edits and effective sound settings stay synchronized across tabs", async ({ page, context }) => {
    await page.goto("#/search/Example");
    const other = await context.newPage();
    await other.goto("#/playlist");
    await button(page, "Play all").first().click();
    await expect(other.locator("#btn-list-collapse")).toHaveText(/3/);
    await other.locator("#btn-volume").click();
    await other.locator("#volume").fill("31");
    await other.locator("#volume-mute").click();
    await expect.poll(() => page.locator("audio").evaluate(el => [el.volume, el.muted])).toEqual([0.31, true]);
    await expect(page.locator("#volume")).toHaveValue("31");
    await other.locator("#btn-volume").click();
    for (const tab of [other, page]) await tab.locator("#btn-list-collapse").click();
    const tracks = page.locator("ol [data-track]");
    await other.locator("ol .move-track").first().press("ArrowDown");
    await expect(tracks.first()).toContainText("Amber");
    await button(tracks.first(), "Remove from queue").click();
    await expect(other.locator("ol [data-track]")).toHaveCount(2);
    await button(other, "Clear queue").click();
    await expect(tracks).toHaveCount(0);
    await expect.poll(() => records(page, "queue")).toEqual([{ id: 1, songsCollections: [] }]);
});

test("deduplicate older and newer measurements, delete a single play and rebuild totals", async ({ page }) => {
    const old = { id_rel: 1, date: "2025-01-01T12:00:00Z" };
    const fresh = { ...old, seconds: 27 };
    const b = { ...old, id_rel: 2, seconds: 14 };
    await restore(page, [old, old, b]);
    await compareHistory(page);
    await restore(page, [fresh, { ...b, seconds: 5 }, fresh]);
    await restore(page, [old, { ...fresh, seconds: 0 }, b]);
    await compareHistory(page);
    const rows = await records(page, "listened");
    expect(rows.map(row => row.seconds)).toEqual([27, 14]);
    await page.goto("#/recap");
    await page.getByLabel("Recap year").fill("2025");
    await expect(page.locator(".recap-stats dd").first()).toHaveText("2");
    await button(page, "Recent plays").click();
    page.once("dialog", dialog => dialog.accept());
    await button(page.locator("main"), "Delete").first().click();
    await expect(page.locator(".recap-stats dd").first()).toHaveText("1");
    await compareHistory(page);
    const [event] = await records(page, "listened");
    const day = (await records(page, "daily")).find(row => row.day === "2025-01-01");
    expect(day.songs[event.id_rel].measured).toBe(event.seconds);
});

test("undo restores play state, seek position and periodic checkpoints", async ({ page }) => {
    await page.goto("#/search/Example");
    await button(page, "Play all").first().click();
    const audio = page.locator("audio");
    await expect.poll(() => audio.evaluate(el => el.currentTime)).toBeGreaterThan(0);
    await audio.evaluate(el => { el.currentTime = 12; });
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.configs).position)).toBeGreaterThanOrEqual(12);
    await page.locator("#btn-list-collapse").click();
    for (const paused of [false, true]) {
        if (paused) await page.locator("#btn-play").click();
        const before = await audio.evaluate(el => el.currentTime);
        await button(page, "Clear queue").click();
        await button(page, "Undo").click();
        await expect.poll(() => audio.evaluate(el => el.currentTime)).toBeGreaterThanOrEqual(before - 0.1);
        await expect.poll(() => audio.evaluate(el => el.paused)).toBe(paused);
    }
    expect(await records(page, "listened")).toHaveLength(1);
});

test("recover by song ID with no local songs and cancel abandoned refresh", async ({ page }) => {
    await restore(page, [], [{ title: "Broken", thumbnail: "", id: 1, songsCollections: [1, 2, 99] }], []);
    await page.goto("#/playlist/1");
    const url = "**/ann_song_ids_request";
    const request = page.waitForRequest(url);
    await button(page, "Refresh tracks").click();
    expect((await request).postDataJSON().ann_song_ids).toEqual([1, 2, 99]);
    await expect(page.locator("main .play-now")).toHaveCount(2);
    await expect(page.getByText(/no match.*99/)).toBeVisible();
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route(url, async route => {
        await gate;
        await route.fulfill({ json: [{ ...songs[0], annSongId: 99 }] });
    });
    const pending = page.waitForRequest(url);
    await button(page, "Refresh tracks").click();
    await pending;
    await page.goto("#/playlist");
    await expect(page.getByRole("heading", { name: "Broken" })).toBeVisible();
    release();
    await page.unrouteAll({ behavior: "wait" });
    expect((await records(page, "songs")).map(song => song.annSongId)).toEqual([1, 2]);
});

test("opt-in saves a complete track and plays it after an offline reload", async ({ page, context }) => {
    await page.goto("#/search/Example");
    await button(page, "Play all").first().click();
    await expect.poll(() => page.locator("audio").evaluate(el => el.currentTime)).toBeGreaterThan(0);
    expect(await records(page, "media")).toHaveLength(0);
    await button(page, "Settings").click();
    await page.locator("#switch-offline-media").check();
    await page.keyboard.press("Escape");
    await expect.poll(async () => (await records(page, "media")).length).toBe(1);
    await page.goto("#/playlist");
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.unrouteAll();
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator(".track-title")).toHaveText("Moon");
    await page.getByRole("link", { name: "Offline media", exact: true }).click();
    await expect(button(page, "Play Moon")).toBeVisible();
    await page.locator("#btn-play").click();
    await expect.poll(() => page.locator("audio").evaluate(el => el.currentSrc.startsWith("blob:") && el.currentTime > 0)).toBe(true);
});

test("favorites and offline media are direct navigation links at mobile and desktop widths", async ({ page }) => {
    await page.goto("#/playlist");
    const nav = page.locator("nav.navbar");
    for (const width of [320, 390, 768, 992, 1200, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        for (const [name, path] of [["Favorites", "/favorites"], ["Offline media", "/offline"]]) {
            const link = nav.getByRole("link", { name, exact: true });
            await link.click();
            await expect(link).toHaveAttribute("aria-current", "page");
            await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
            expect(new URL(page.url()).hash).toBe("#" + path);
        }
        expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    }
});

test("manual download works without autoplay or automatic storage and updates every track button", async ({ page }) => {
    await page.goto("#/search/Example");
    const row = page.locator('main [data-track="1"]').first();
    await button(row, "Download audio for offline listening · Moon").click();
    await expect(button(row, "Available offline · Moon")).toBeDisabled();
    expect(await records(page, "listened")).toHaveLength(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.configs).offlineMedia)).toBe(false);
    await button(page, "Play all").first().click();
    await expect(button(page.locator("footer"), "Available offline · Moon")).toBeDisabled();
    await page.locator("#btn-list-collapse").click();
    const queue = page.locator("ol.list-group");
    await button(queue, "Download audio for offline listening · Amber").click();
    await expect(button(queue, "Available offline · Amber")).toBeDisabled();
    await page.locator("nav").getByRole("link", { name: "Offline media" }).click();
    await expect(page.locator("main .play-now")).toHaveCount(2);
    expect((await records(page, "media")).map(row => [row.annSongId, row.video])).toEqual([[1, false], [2, false]]);
});

test("video playback only downloads separate audio, and skips video-only tracks", async ({ page }) => {
    const mixed = [{ ...songs[0], HQ: "moon.webm" }, { ...songs[1], HQ: "amber.webm", audio: null }];
    await page.route("**/api/search_request", route => route.fulfill({ json: mixed }));
    const downloads = [];
    page.on("request", request => {
        if (request.resourceType() === "fetch" && request.url().includes(".animemusicquiz.com/")) {
            downloads.push(new URL(request.url()).pathname);
        }
    });
    await page.goto("#/search/Example");
    await expect(button(page, "No separate audio track available · Amber")).toBeDisabled();
    await button(page, "Settings").click();
    await page.locator("#switch-offline-media").check();
    await page.keyboard.press("Escape");
    await page.locator("#btn-more").click();
    await page.getByLabel("720p", { exact: true }).check();
    await page.locator("#btn-more").click();
    await button(page, "Play all").first().click();
    await expect.poll(() => page.locator("video").evaluate(el => el.currentSrc)).toContain("moon.webm");
    await expect.poll(async () => (await records(page, "media")).length).toBe(1);
    await page.locator("#btn-next").click();
    await expect.poll(() => page.locator("video").evaluate(el => el.currentSrc.endsWith("/amber.webm") && el.currentTime > 0)).toBe(true);
    expect(downloads).toEqual(["/track1.mp3"]);
    const saved = await records(page, "media");
    expect(saved).toHaveLength(1);
    expect(saved[0].url).toContain("track1.mp3");
    expect(saved[0].video).toBe(false);
});

test("a video response cannot be stored as audio even on an mp3 URL", async ({ page }) => {
    await page.route("**/track1.mp3", route => route.fulfill({
        contentType: "video/webm", headers: { "Access-Control-Allow-Origin": "*" }, body: "unexpected video",
    }));
    await page.goto("#/search/Example");
    const action = button(page, "Download audio for offline listening · Moon");
    await action.click();
    await expect(page.getByText(/Could not save this track offline/)).toBeVisible();
    await expect(action).toBeEnabled();
    expect(await records(page, "media")).toHaveLength(0);
});

async function automaticStorage(page, limit, seconds) {
    await page.route("**/track*.mp3", route => route.request().resourceType() === "fetch"
        ? route.fulfill({ contentType: "audio/wav", headers: { "Access-Control-Allow-Origin": "*" }, body: silence(seconds) })
        : route.fallback());
    await page.goto("#/search/Example");
    await button(page, "Settings").click();
    await expect(page.locator("#automatic-limit")).toHaveValue("500");
    await page.locator("#automatic-limit").fill(String(limit));
    await button(page, "Apply limit").click();
    await expect(button(page, "Apply limit")).toBeDisabled();
    await page.locator("#switch-offline-media").check();
    await page.keyboard.press("Escape");
}

test("automatic storage replaces the oldest track and lets a user protect an audio without re-downloading", async ({ page }) => {
    await automaticStorage(page, 1, 60);
    const main = page.locator("main");
    for (const name of ["Blue", "Moon", "Amber"]) {
        await button(main, "Play " + name).click();
        await expect(button(main, "Protect automatic download · " + name)).toBeEnabled();
    }
    expect((await records(page, "media")).map(row => row.annSongId)).toEqual([1, 2]);
    await button(main, "Download audio for offline listening · Blue").click();
    await expect(button(main, "Available offline · Blue")).toBeDisabled();
    await page.goto("#/offline");
    await page.route("**/track*.mp3", route => route.abort());
    await button(main, "Protect automatic download · Moon").click();
    await expect(button(main, "Available offline · Moon")).toBeDisabled();
    await button(page, "Settings").click();
    await page.getByLabel("Clear data", { exact: true }).selectOption("automaticDownloads");
    page.once("dialog", dialog => dialog.accept());
    await button(page.locator("#configsModal"), "Delete").click();
    await expect.poll(async () => (await records(page, "media")).map(row => [row.annSongId, row.mode]))
        .toEqual([[1, "manual"], [3, "manual"]]);
    await page.reload();
    expect(await page.evaluate(() => JSON.parse(localStorage.configs).automaticLimitMiB)).toBe(1);
    await expect(page.locator("main .play-now")).toHaveCount(2);
});

test("reducing the automatic limit prunes only on apply and shows remaining site quota", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator.storage, "estimate", {
        value: async () => ({ quota: 4 * 1024 ** 3, usage: 1.5 * 1024 ** 3 }),
    }));
    await automaticStorage(page, 2, 90);
    const main = page.locator("main");
    for (const name of ["Amber", "Moon"]) {
        await button(main, "Play " + name).click();
        await expect(button(main, "Protect automatic download · " + name)).toBeEnabled();
    }
    await button(page, "Settings").click();
    const settings = page.locator("#configsModal");
    await expect(settings.getByText("2.5 GiB")).toBeVisible();
    await page.locator("#automatic-limit").fill("1");
    expect(await records(page, "media")).toHaveLength(2);
    await button(page, "Apply limit").click();
    await expect.poll(async () => (await records(page, "media")).map(row => row.annSongId)).toEqual([1]);
    await page.keyboard.press("Escape");
    await page.goto("#/offline");
    await expect(main.getByText("2.5 GiB")).toBeVisible();
    await expect(main.getByText(/Remaining automatic allowance/)).toContainText("KiB");
});

test("manual downloads can exceed the automatic limit even if storage estimates are denied", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator.storage, "estimate", {
        value: async () => { throw new DOMException("Denied", "SecurityError"); },
    }));
    await automaticStorage(page, 1, 140);
    await button(page, "Play Moon").click();
    await expect(page.getByText(/This audio exceeds the automatic limit/)).toBeVisible();
    expect(await records(page, "media")).toHaveLength(0);
    await button(page.locator("main"), "Download audio for offline listening · Moon").click();
    await expect(button(page.locator("main"), "Available offline · Moon")).toBeDisabled();
    const [saved] = await records(page, "media");
    expect(saved.mode).toBe("manual");
    expect(saved.size).toBeGreaterThan(1024 ** 2);
    await page.goto("#/offline");
    await expect(page.locator("main").getByText(/browser did not report/)).toBeVisible();
});

test("a low site quota can free automatic audio for a manual download but never protected audio", async ({ page }) => {
    await automaticStorage(page, 5, 60);
    const main = page.locator("main");
    await button(main, "Play Moon").click();
    await expect(button(main, "Protect automatic download · Moon")).toBeEnabled();
    await page.evaluate(() => Object.defineProperty(navigator.storage, "estimate", {
        configurable: true, value: async () => ({ quota: 1024 ** 2, usage: 1024 ** 2 - 1024 }),
    }));
    await button(main, "Download audio for offline listening · Blue").click();
    await expect(button(main, "Available offline · Blue")).toBeDisabled();
    await button(main, "Download audio for offline listening · Amber").click();
    await expect(page.getByText(/Browser storage is full/)).toBeVisible();
    expect((await records(page, "media")).map(row => [row.annSongId, row.mode])).toEqual([[3, "manual"]]);
    await page.goto("#/offline");
    await expect(main.getByText("1 KiB", { exact: true })).toBeVisible();
    await page.evaluate(() => Object.defineProperty(navigator.storage, "estimate", {
        value: async () => ({ quota: 1024 ** 2, usage: 0 }),
    }));
    await button(main, "Refresh storage estimate").click();
    await expect(main.getByText("1 MiB", { exact: true })).toBeVisible();
});

test("a failed write rolls back automatic eviction and leaves manual downloads intact", async ({ page }) => {
    await automaticStorage(page, 1, 90);
    const main = page.locator("main");
    await button(main, "Download audio for offline listening · Blue").click();
    await expect(button(main, "Available offline · Blue")).toBeDisabled();
    await button(main, "Play Moon").click();
    await expect(button(main, "Protect automatic download · Moon")).toBeEnabled();
    await page.evaluate(() => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (value, ...args) {
            if (this.name === "media" && value.annSongId === 2) {
                throw new DOMException("Quota exceeded", "QuotaExceededError");
            }
            return put.call(this, value, ...args);
        };
    });
    await button(main, "Play Amber").click();
    await expect(page.getByText(/Browser storage is full/)).toBeVisible();
    expect((await records(page, "media")).map(row => [row.annSongId, row.mode]))
        .toEqual([[1, "automatic"], [3, "manual"]]);
});

test("v2 media with no download origin stays protected after upgrading", async ({ page }) => {
    await page.goto("/manifest.json");
    await page.evaluate(track => new Promise((resolve, reject) => {
        const open = indexedDB.open("ASP", 20);
        open.onerror = () => reject(open.error);
        open.onupgradeneeded = () => {
            const db = open.result;
            db.createObjectStore("songs", { keyPath: "annSongId" }).add(track);
            const legacy = db.createObjectStore("songsData", { keyPath: "annSongId" });
            for (const key of ["audio", "HQ", "MQ"]) legacy.createIndex(key, key);
            for (const name of ["playlists", "queue", "listened", "listenedPlaylist"]) {
                const table = db.createObjectStore(name, { keyPath: "id", autoIncrement: true });
                if (name.startsWith("listened")) for (const key of ["date", "id_rel"]) table.createIndex(key, key);
            }
            db.createObjectStore("thumbnails", { keyPath: "annId" });
            db.createObjectStore("daily", { keyPath: "day" });
            const blob = new Blob([new Uint8Array(2 * 1024 ** 2)], { type: "audio/mpeg" });
            db.createObjectStore("media", { keyPath: "annSongId" }).add({
                annSongId: track.annSongId, size: blob.size, blob, video: false, url: "https://example.org/old.mp3",
            });
        };
        open.onsuccess = () => { open.result.close(); resolve(); };
    }), songs[0]);
    await page.goto("/#/offline");
    await expect(page.locator("main").getByText("Manual and protected downloads · 2 MiB")).toBeVisible();
    await button(page, "Settings").click();
    await page.locator("#automatic-limit").fill("1");
    await button(page, "Apply limit").click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.configs).automaticLimitMiB)).toBe(1);
    await page.keyboard.press("Escape");
    await expect(button(page.locator("main"), "Available offline · Moon")).toBeDisabled();
    expect((await records(page, "media"))[0].size).toBe(2 * 1024 ** 2);
});

test("upgrade a v1 copy without losing songs, legacy data, favorites, queue or plays", async ({ page }) => {
    await page.goto("/manifest.json");
    await page.evaluate(tracks => new Promise((resolve, reject) => {
        const request = indexedDB.open("ASP", 10);
        request.onerror = () => reject(request.error);
        request.onupgradeneeded = () => {
            const db = request.result;
            const store = (name, keyPath, keys) => {
                const table = db.createObjectStore(name, { keyPath, autoIncrement: keyPath === "id" });
                for (const key of keys.split(",")) table.createIndex(key, key, { unique: name === "queue" });
                return table;
            };
            store("songs", "annSongId", "annId,animeENName,animeJPName,animeVintage,animeType,arrangers,artists,composers,audio,HQ,MQ,songType,songName,songArtist").add(tracks[1]);
            store("songsData", "annSongId", "HQ,MQ,audio").add({ annSongId: 2, audio: "sample.mp3" });
            store("playlists", "id", "title,thumbnail,songsCollections").add({ title: "Old", thumbnail: "", favorites: true, songsCollections: [2] });
            store("queue", "id", "songsCollections").add({ songsCollections: [2] });
            store("listened", "id", "id_rel,date").add({ id_rel: 2, date: new Date().toISOString(), seconds: 7 });
            store("listenedPlaylist", "id", "id_rel,date").add({ id_rel: 1, date: new Date().toISOString() });
            store("thumbnails", "annId", "url").add({ annId: 13, url: "https://example.org/example.jpg", updatedAt: Date.now() });
        };
        request.onsuccess = () => { request.result.close(); resolve(); };
    }), songs);
    await page.goto("/#/favorites");
    await expect(page.locator("main .play-now")).toHaveCount(1);
    await expect(page.locator(".track-title")).toHaveText("Amber");
    await page.goto("#/recap");
    await expect(page.locator(".recap-stats dd").last()).toHaveText("7s");
    expect(await records(page, "songsData")).toEqual([{ annSongId: 2, audio: "sample.mp3" }]);
    expect((await records(page, "listenedPlaylist"))[0].id_rel).toBe(1);
});

test("periodic saves do not scan raw history in Recap or Home and survive without pagehide", async ({ page, context }) => {
    await page.goto("#/search/Example");
    await button(page, "Play all").first().click();
    await page.goto("#/recap");
    const home = await context.newPage();
    await home.goto("#/");
    await expect(page.locator(".recap-stats dd").first()).toHaveText("1");
    await expect(home.locator("#home-recap")).toBeVisible();
    for (const tab of [page, home]) await tab.evaluate(() => {
        window.historyScans = 0;
        for (const prototype of [IDBObjectStore.prototype, IDBIndex.prototype]) {
            for (const key of ["getAll", "openCursor"]) {
                const original = prototype[key];
                prototype[key] = function (...args) {
                    if ((this.objectStore ?? this).name === "listened") window.historyScans++;
                    return original.apply(this, args);
                };
            }
        }
    });
    await expect.poll(async () => (await records(page, "daily")).find(row => row.day[0] !== "!")?.songs[1].measured,
        { timeout: 14000 }).toBeGreaterThanOrEqual(5);
    for (const tab of [page, home]) expect(await tab.evaluate(() => window.historyScans)).toBe(0);
    const restored = await context.newPage();
    await restored.goto("#/playlist");
    await expect.poll(() => restored.locator("audio").evaluate(el => el.currentTime)).toBeGreaterThanOrEqual(5);
    const saved = await restored.locator("audio").evaluate(el => el.currentTime);
    const actual = await page.locator("audio").evaluate(el => el.currentTime);
    expect(actual - saved).toBeLessThan(5.5);
    await page.locator("#btn-play").click();
    await compareHistory(page);
    await button(page, "Settings").click();
    await page.getByLabel("Clear data", { exact: true }).selectOption("history");
    page.once("dialog", dialog => dialog.accept());
    await button(page.locator("#configsModal"), "Delete").click();
    await expect(page.locator(".recap-stats dd").first()).toHaveText("0");
    await compareHistory(page);
    expect(await records(page, "listened")).toEqual([]);
});

test("search link and saved search keep criteria, grouping and reverse order", async ({ page }) => {
    await page.goto("#/search/Example");
    await page.getByText(/Advanced search/).click();
    await page.locator("main details input").nth(1).fill("Am");
    await button(page, "Artist name").click();
    await page.locator("main .filter-row button.btn").last().click();
    await expect(page.locator("main .play-now")).toHaveCount(1);
    await button(page, "Save search").click();
    await page.evaluate(() => Object.defineProperty(navigator, "share", { value: async data => { window.link = data.url; } }));
    await button(page, "Share").click();
    const link = await page.evaluate(() => window.link);
    expect(link).toContain("reverse=1");
    expect(link).toContain("Song+name=Am");
    await page.goto("#/search");
    await page.locator("main details a").first().click();
    await expect(page).toHaveURL(link);
    await page.reload();
    await expect(button(page, "Play Amber")).toBeVisible();
    await expect(page.locator("main .play-now")).toHaveCount(1);
});

test("timer, private listening, queue filter and multi-remove", async ({ page }) => {
    await page.goto("#/search/Example");
    await button(page, "Settings").click();
    await page.locator("#switch-private").check();
    await page.keyboard.press("Escape");
    await button(page, "Play all").first().click();
    await page.locator("#btn-more").click();
    await page.locator("#menu-more select").selectOption("5");
    await expect(page.locator("#menu-more output")).toHaveText(/05:00|04:5\d/);
    await page.locator("#menu-more select").selectOption("-1");
    await page.locator("#btn-more").click();
    await page.locator("audio").evaluate(el => { el.currentTime = el.duration - 0.2; });
    await expect.poll(() => page.locator("audio").evaluate(el => el.ended)).toBe(true);
    await expect(page.locator(".track-title")).toHaveText("Moon");
    expect(await records(page, "listened")).toHaveLength(0);
    await page.locator("#btn-list-collapse").click();
    await page.getByLabel("Search queue").fill("Blue");
    await expect(page.locator("ol [data-track]")).toHaveCount(1);
    await page.getByLabel("Select Blue").check();
    await page.getByLabel("Search queue").fill("");
    await page.getByLabel("Select Amber").check();
    await button(page, "Remove (2)").click();
    await expect(page.locator("ol [data-track]")).toHaveCount(1);
    await expect(page.locator("ol [data-track]")).toContainText("Moon");
});

test("skip one unavailable track online, stop on request and resume only if permitted", async ({ page, context }) => {
    await page.route("**/track1.mp3", route => route.fulfill({ status: 404 }));
    await page.goto("#/search/Example");
    await button(page, "Play all").first().click();
    await expect(page.locator(".track-title")).toHaveText("Amber");
    await button(page, "Settings").click();
    await page.locator("#switch-reconnect").check();
    await page.locator("#switch-skip-missing").uncheck();
    await page.keyboard.press("Escape");
    await button(page, "Play all").first().click();
    await expect(page.getByText(/Press Play to retry/)).toBeVisible();
    await expect(page.locator(".track-title")).toHaveText("Moon");
    for (const cancel of [false, true]) {
        await context.setOffline(true);
        await page.waitForFunction(() => !navigator.onLine);
        await page.locator("#btn-next").click();
        await expect(button(page, "Cancel automatic resume")).toBeVisible();
        if (cancel) await button(page, "Cancel automatic resume").click();
        await context.setOffline(false);
        await page.waitForFunction(() => navigator.onLine);
        if (cancel) {
            await expect(page.locator(".track-title")).toHaveText("Blue");
            await expect(page.getByText(/Press Play to retry/)).toBeVisible();
        } else {
            await expect(page.locator(".track-title")).toHaveText("Amber");
            await expect.poll(() => page.locator("audio").evaluate(el => el.currentTime)).toBeGreaterThan(0);
        }
    }
    await page.locator("#btn-list-collapse").click();
    await expect(page.getByText(/Played in this tab/)).toBeVisible();
});

test("pin, categorize and reorder playlists with permitted anime artwork", async ({ page }) => {
    await page.route("https://cdn.animenewsnetwork.com/**", route => route.fulfill({
        contentType: "application/xml", body: '<ann><anime><info type="Picture"><img width="128" height="128" src="https://example.org/art.jpg"/></info></anime></ann>',
    }));
    await page.route("https://example.org/art.jpg", route => route.abort());
    await restore(page, [], ["North", "South"].map((title, i) => ({ title, thumbnail: "", id: i + 1, songsCollections: [1, 2] })));
    await button(page, "Move up South").click();
    await expect(page.locator("article").first()).toContainText("South");
    await page.goto("#/playlist/1");
    await button(page, "Edit").click();
    const form = page.locator("#playlist-create");
    await form.getByLabel("Category").fill("Road");
    await form.getByLabel("Pin to Home").check();
    await button(form, "Use anime covers").click();
    await expect(form.locator("img")).toHaveCount(1);
    await button(form, "Save").click();
    await expect(form).toHaveCount(0);
    await page.goto("#/playlist");
    await page.reload();
    await expect(page.locator("article").first()).toContainText("South");
    await page.getByLabel("Category").selectOption("Road");
    await expect(page.locator("article")).toHaveCount(1);
    await page.goto("#/");
    await expect(page.locator("article").first()).toContainText("North");
    expect((await records(page, "playlists"))[0].artwork).toEqual(["https://example.org/art.jpg"]);
});

test("preview orphan cleanup preserves favorites and history, shows missing IDs and sizes", async ({ page }) => {
    await restore(page, [{ id_rel: 2, date: "2025-01-01T12:00:00Z" }],
        [{ title: "Stars", favorites: true, thumbnail: "", id: 1, songsCollections: [1, 99] }]);
    await button(page, "Settings").click();
    await button(page, "Review storage and tracks").click();
    const settings = page.locator("#configsModal");
    await expect(settings.getByText(/Estimated data sizes/)).toBeVisible();
    await settings.getByText(/Missing records/).click();
    await expect(settings.getByText("99", { exact: true })).toBeVisible();
    await settings.getByText(/Unlinked songs ·/).click();
    await expect(settings.getByText(/Blue · Singer/)).toBeVisible();
    page.once("dialog", dialog => dialog.accept());
    await button(page, "Remove listed unlinked songs").click();
    await expect(settings.getByText(/Unlinked songs · 0/)).toBeVisible();
    expect((await records(page, "songs")).map(song => song.annSongId)).toEqual([1, 2]);
});

test("annual highlights, previous ranking, CSV export and hiding heard tracks", async ({ page }) => {
    await restore(page, [1, 1, 2, 2, 2, 1].map((id_rel, i) => ({
        id_rel, date: (i < 3 ? "2024" : "2025") + "-01-0" + (i + 1) + "T12:00:00Z", seconds: 5,
    })));
    await page.goto("#/recap");
    await page.getByLabel("Recap year").fill("2025");
    await page.getByText(/Your year in music/).click();
    await expect(page.getByText("Most active day")).toBeVisible();
    await button(page, "Compare periods").click();
    await expect(page.locator("main ol li").first()).toContainText("Amber · Singer↑ 1");
    const download = page.waitForEvent("download");
    await button(page, "Export CSV").click();
    const csv = await readFile(await (await download).path(), "utf8");
    expect(csv.split("\r\n")[1]).toContain('2,"Amber"');
    await page.goto("#/");
    await page.getByLabel("Based on my listening").check();
    await page.getByLabel("Hide songs already played").check();
    await expect(page.locator("main .feed-component .play-now")).toHaveCount(1);
    await expect(button(page, "Play Blue").first()).toBeVisible();
});

test("personalized Discovery ranks the whole local library but only shows 50 songs", async ({ page }) => {
    const tracks = Array.from({ length: 2239 }, (_, i) => ({
        ...songs[0], annSongId: i + 1, songName: "Song " + (i + 1),
        annId: i >= 2237 ? 99 : 13, artists: [], songArtist: "Artist " + i,
    }));
    await restore(page, [{ id_rel: 2239, date: "2025-01-01T12:00:00Z" }], [], tracks);
    const calls = [];
    await page.route("**/api/*random_songs", route => {
        calls.push(route.request().postDataJSON().n);
        return route.fulfill({ json: tracks.slice(0, 50) });
    });
    await page.goto("#/");
    const feed = page.locator(".feed-component");
    await expect(feed.locator("summary")).toContainText("50/50");
    await page.getByLabel("Based on my listening").check();
    await expect(button(feed, "Play Song 2238")).toBeVisible();
    await expect(feed.locator("summary")).toContainText("50/50");
    await page.getByLabel("Hide songs already played").check();
    await button(feed, "Show more").click();
    await expect(feed.locator(".play-now")).toHaveCount(50);
    await expect(button(feed, "Play Song 2239")).toHaveCount(0);
    await page.reload();
    await expect(button(feed, "Play Song 2238")).toBeVisible();
    await feed.locator("summary").click();
    await feed.locator("details input").nth(1).fill("Song 2238");
    await expect(feed.locator("summary")).toContainText("1/50");
    expect(calls).toEqual([50]);
    await button(feed, "Refresh").click();
    await expect.poll(() => calls).toEqual([50, 50]);
});

test("personalized Discovery requests only the missing slots after excluding played songs", async ({ page }) => {
    const tracks = Array.from({ length: 48 }, (_, i) => ({ ...songs[0], annSongId: i + 100 }));
    await restore(page, [{ id_rel: 100, date: "2025-01-01T12:00:00Z" }], [], tracks,
        { personalize: true, hidePlayed: true });
    const calls = [];
    await page.route("**/api/get_n_random_songs", route => {
        calls.push(route.request().postDataJSON().n);
        return route.fulfill({ json: songs });
    });
    await page.goto("#/");
    const feed = page.locator(".feed-component");
    await expect(feed.locator("summary")).toContainText("50/50");
    await button(feed, "Show more").click();
    await expect(feed.locator(".play-now")).toHaveCount(50);
    expect(calls).toEqual([3]);
});

test("rank song types and genres already available from anime pages", async ({ page }) => {
    await restore(page, [{ id_rel: 1, date: "2025-01-03T12:00:00Z", seconds: 5 }]);
    await page.route("https://anisongdb.com/api/annId_request", route => route.fulfill({
        json: [{ ...songs[0], linked_ids: { myanimelist: 123 } }],
    }));
    await page.route("https://jikan.lucashdo.com/v1/anime/123", route => route.fulfill({
        json: { data: { genres: [{ name: "Adventure" }], titleEnglish: "Example" } },
    }));
    await page.goto("#/anime/13");
    await expect.poll(async () => (await records(page, "thumbnails"))[0]?.genres).toEqual(["Adventure"]);
    await page.goto("#/recap");
    await page.getByLabel("Recap year").fill("2025");
    await button(page, "Rankings").click();
    await button(page, "Anime genres").click();
    await expect(page.getByText("Adventure · 1 play")).toBeVisible();
    await button(page, "Song type").click();
    await expect(page.locator("main ol li").first()).toContainText("1 play");
});

test("backup preview shows name conflicts before cancel and leaves data intact", async ({ page }) => {
    await page.goto("#/playlist");
    await create(page, "Create your first playlist", "Conflict");
    await button(page, "Settings").click();
    const data = { format: "ASP-1", full: false, songs, playlists: [
        { id: 1, title: "Conflict", thumbnail: "", songsCollections: [1] },
    ] };
    let message;
    page.once("dialog", dialog => { message = dialog.message(); return dialog.dismiss(); });
    await page.locator("#configsModal input[type=file]").setInputFiles({
        name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)),
    });
    await expect.poll(() => message).toContain("Matching playlist names");
    expect(message).toContain("Conflict");
    expect(await records(page, "songs")).toHaveLength(0);
    expect(await records(page, "playlists")).toHaveLength(1);
});
