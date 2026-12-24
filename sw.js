// Offline support: serve from cache, refresh in the background.
// Other sites on the same github.io origin share the cache storage, so only
// caches with our own prefix are removed.
// Bump VERSION when changing app files so old caches are cleared.
const VERSION = "v6";
const CACHE = `taboon-${VERSION}`;
const SHELL = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "data/recipes.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "images/cover.jpg",
  "images/yakir.jpg",
  "images/neapolitan-dough.jpg",
  "images/neapolitan-pizza.jpg",
  "images/khachapuri-taboon.jpg",
  "images/sea-bream-taboon.jpg",
  "images/picanha-taboon.jpg",
  "images/taboon-wings.jpg",
  "images/nutella-calzone.jpg",
  "images/tomato-sauce.jpg",
  "images/truffle-cream-sauce.jpg",
  "images/pesto-cream-sauce.jpg",
  "images/polenta-sauce.jpg"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("taboon-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network first (bypassing the HTTP cache) so updates show up right away;
// fall back to the cached copy when offline.
// GitHub Pages' CDN can serve a stale copy for ~10 minutes after a deploy.
// A unique query string makes it fetch the current file from the origin.
function freshRequest(url) {
  const u = new URL(url);
  u.searchParams.set("_", Date.now());
  return new Request(u, { cache: "reload", credentials: "same-origin" });
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const sameOrigin = new URL(e.request.url).origin === self.location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(sameOrigin ? freshRequest(e.request.url) : e.request);
      if (res && (res.ok || res.type === "opaque")) cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      if (cached) return cached;
      throw err;
    }
  })());
});
