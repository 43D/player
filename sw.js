// The build injects a content hash and the asset list, including lazy routes.
const version = "e28f31ed4b805527";
const cacheName = "asp-shell-" + version;
const files = ["assets/Favorites-ByMfDkss.js","assets/PageHeader-DAVL9TF9.js","assets/Season-96Xdd0my.js","assets/anime-B2rNB7wK.js","assets/artist-DDitDzeR.js","assets/bootstrap-icons-BHUGvtHM.woff","assets/bootstrap-icons-DJdhg9lH.woff2","assets/index-DOc9LOj6.css","assets/index-EZJaLJ0y.js","assets/playlist-DeiN2hhA.js","assets/playlist-edit-DW8tQla6.js","assets/recap-C6FgUKhp.js","assets/translations-Cn1LJeT2.js","img/cover.jpg","img/icons-192.png","img/icons-512.png","img/icons-vector.svg","index.html","logo.png","manifest.json"];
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
