// The build injects a content hash and the asset list, including lazy routes.
const version = "479db88d04b690a1";
const cacheName = "asp-shell-" + version;
const files = ["assets/Favorites-DTFkkzpT.js","assets/PageHeader-CAYozBuC.js","assets/Season-BoBTy-oA.js","assets/anime-ChvWtsuA.js","assets/artist-B9J6Gw5h.js","assets/bootstrap-icons-BHUGvtHM.woff","assets/bootstrap-icons-DJdhg9lH.woff2","assets/index-Bs7_6bpR.css","assets/index-Q_edMfY1.js","assets/playlist-KDNIypnT.js","assets/playlist-edit-Bsm5Plyk.js","assets/recap-CmhGvxa8.js","assets/translations-Dbd6PDFy.js","img/cover.jpg","img/icons-192.png","img/icons-512.png","img/icons-vector.svg","index.html","logo.png","manifest.json"];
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
