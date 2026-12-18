import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const origin = "https://player.43d.dev.br";

test("production assets and the PWA use the domain root", async ({ page, request }) => {
    await page.goto("/#/playlist");
    await expect(page.locator("main h1")).toBeVisible();
    const resources = await page.locator("script[src], link[href]").evaluateAll(nodes =>
        nodes.map(node => new URL(node.src || node.href).pathname));
    expect(resources).toContain("/manifest.json");
    expect(resources).toContainEqual(expect.stringMatching(/^\/assets\/index-.*\.js$/));
    expect(resources.some(path => path.startsWith("/player/"))).toBe(false);
    const manifest = await (await request.get("/manifest.json")).json();
    expect(manifest.scope).toBe("/");
    expect(manifest.start_url).toBe("/?source=pwa");
    expect(manifest.id).toBe(manifest.start_url);
    for (const { src } of [...manifest.icons, ...manifest.screenshots]) {
        expect(src).toMatch(/^\/img\//);
        expect((await request.get(src)).headers()["content-type"]).toMatch(/^image\//);
    }
    expect((await readFile("dist/CNAME", "utf8")).trim()).toBe(new URL(origin).hostname);
});

test.describe("GitHub Pages links", () => {
    test.use({ serviceWorkers: "block" });

    test("replace the old project path and keep the query and hash route", async ({ page, request }) => {
        // Serve both hosts from the preview build without contacting the public sites.
        await page.route("https://43d.github.io/**", async route => {
            if (!route.request().isNavigationRequest()) return route.abort();
            const response = await request.get("/index.html");
            await route.fulfill({ response });
        });
        await page.route(origin + "/**", async route => {
            const url = new URL(route.request().url());
            const response = await request.get(url.pathname + url.search);
            await route.fulfill({ response });
        });

        const route = "?source=pwa#/playlist";
        await page.goto("https://43d.github.io/player/" + route, { waitUntil: "commit" });
        await expect(page).toHaveURL(origin + "/" + route);
        await expect(page.getByRole("heading", { name: "Playlists" }).first()).toBeVisible();
    });
});
