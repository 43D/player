import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4189/player/";

export default defineConfig({
    testDir: "tests/browser",
    forbidOnly: !!process.env.CI,
    workers: 2,
    use: { baseURL, locale: "en-US", trace: "retain-on-failure" },
    projects: [
        { name: "chromium", use: { browserName: "chromium",
            channel: process.platform === "win32" ? "msedge" : undefined } },
        { name: "firefox", use: { browserName: "firefox" } },
    ],
    webServer: {
        command: "npm run preview -- --host 127.0.0.1 --port 4189 --strictPort",
        url: baseURL,
    },
});
