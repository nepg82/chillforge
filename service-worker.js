const CACHE_NAME = "chillforge-cache-v2.3.3";

const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./lib/theory.js",
  "./lib/instruments.js",
  "./lib/parts.js",
  "./lib/fx.js",
  "./records/chillwave.js",
  "./manifest.json",
  "./app-icons/app-icon-192.png",
  "./app-icons/app-icon-512.png"
];

// Install: Cache all assets cleanly
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        APP_SHELL.map((url) =>
          fetch(url, { cache: "reload" }).then((res) => {
            if (!res.ok) throw new Error(url + " " + res.status);
            return cache.put(url, res);
          })
        )
      )
    )
  );
  self.skipWaiting();
});

// Activate: clean up old caches from previous versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(key => key.startsWith('chillforge-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first for app shell / same-origin assets, falling back to
// network. This keeps the beat generator fully playable offline once it
// has been loaded once.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          // Only cache successful, basic/opaque responses.
          if (
            response &&
            (response.status === 200 || response.type === "opaque")
          ) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, clone);
            });
          }
          return response;
        })
        .catch(() => {
          // Offline and not cached: for navigations, fall back to the
          // cached app shell so the app still opens.
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    })
  );
});
