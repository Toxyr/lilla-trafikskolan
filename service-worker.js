const CACHE_NAME = "lilla-trafikskolan-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request)));
    return;
  }
  if (url.hostname.endsWith("transportstyrelsen.se") && event.request.destination === "image") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request.url);
      if (cached) return cached;
      try {
        const response = await fetch(event.request);
        if (response.ok || response.type === "opaque") await cache.put(event.request.url, response.clone());
        return response;
      } catch (e) {
        return new Response("", {status: 504, statusText: "Offline image not cached"});
      }
    })());
  }
});
