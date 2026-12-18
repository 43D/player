// The build injects a content hash and the asset list, including lazy routes.
const version = "__ASP_VERSION__";
const cacheName = "asp-shell-" + version;
const files = /* ASP_ASSETS */ [];
const scope = self.registration.scope;
const assetURLs = new Set(files.map(file => new URL(file, scope).href));

self.addEventListener("install", event => {
    if (files.length) event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...assetURLs])));
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith("asp-shell-") && name !== cacheName)
            .map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener("message", event => {
    if (event.data === "activate") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET" || !request.url.startsWith(scope)) return;
    const url = new URL(request.url);
    const home = new URL("index.html", scope).href;
    const target = request.mode === "navigate" && [scope, home].includes(url.origin + url.pathname)
        ? home : url.href;
    if (!assetURLs.has(target)) return;
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(target)) || fetch(request)));
});
