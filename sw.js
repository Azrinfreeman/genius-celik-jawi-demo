// Offline support for the web build (not used inside the Android APK).
// The app shell is pre-cached; images and voices are cached the first time they play.
const CACHE = "genius-jawi-v10";
const APP_SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/styles.css",
  "assets/fonts/NotoNaskhArabic-Variable.ttf",
  "assets/fonts/Outfit-Variable.ttf",
  "css/game-ui.css",
  "css/game-world-v2.css",
  "js/game-data.js",
  "js/storage.js",
  "js/pronunciation.js",
  "js/config.js",
  "js/online-client.js",
  "js/app.js",
  "assets/app-logo-256.png",
  "assets/menu-bg.webp",
  "assets/ui/game-icons.svg",
  "assets/ui/owl-guide.webp",
  "assets/ui/owl-welcome.webp",
  "assets/ui/owl-thinking.webp",
  "assets/ui/owl-celebrate.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Pages: network first so updates arrive, cached copy when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("index.html", copy));
          return response;
        })
        .catch(() => caches.match("index.html"))
    );
    return;
  }

  // Everything else: cache first, then network (and remember it). Versioned
  // ?v= query strings in index.html make new CSS/JS fetch fresh copies.
  event.respondWith(
    caches.match(request, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request, { ignoreSearch: true }));
    })
  );
});
