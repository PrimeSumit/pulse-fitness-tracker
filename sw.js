const CACHE_NAME = "pulse-v2";

// All the files our app needs to run completely offline
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  // External assets (Google Fonts & Chart.js)
  "https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap",
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js",
];

// 1. INSTALL STAGE:
// When the service worker installs, it downloads and caches all ASSETS.
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Caching offline assets");
      return cache.addAll(ASSETS);
    }),
  );
  // Force the waiting service worker to become the active service worker
  self.skipWaiting();
});

// 2. ACTIVATE STAGE:
// Cleans up any old caches if you ever change the CACHE_NAME (e.g., 'pulse-v2')
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
    }),
  );
  // Ensure the service worker takes control of the page immediately
  self.clients.claim();
});

// 3. FETCH STAGE:
// Intercepts all network requests.
// "Cache-First Strategy" -> Checks if we have the file in cache. If yes, serve it. If no, fetch from internet.
self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      return cachedResponse || fetch(e.request);
    }),
  );
});
