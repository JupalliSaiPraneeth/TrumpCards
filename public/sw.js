const CACHE_VERSION = "doraemon-cards-v1";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const CARD_CACHE = `${CACHE_VERSION}-cards`;

const PRECACHE_URLS = [
  "/",
  "/manifest.json",
  "/backsidecard.jpeg",
  "/black-clean.png",
  "/light-clean.png",
  "/mobileblack-clean.png",
  "/mobilelight-clean.png",
  "/win-clean.png",
  "/roundwin-clean.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !k.startsWith(CACHE_VERSION))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache Online Room API calls — online multiplayer always requires live internet.
  if (url.pathname.startsWith("/api/")) return;

  // Never cache large celebration video streams (saves mobile storage).
  if (
    url.hostname === "res.cloudinary.com" &&
    (url.pathname.includes("/video/") ||
      url.pathname.endsWith(".mov") ||
      url.pathname.endsWith(".mp4"))
  ) {
    return;
  }

  // App navigation: network-first, falling back to cached "/" shell when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put("/", copy));
          }
          return response;
        })
        .catch(() => caches.match("/").then((cached) => cached || Response.error()))
    );
    return;
  }

  // Cache-first for Cloudinary card portrait images (enables 100% offline decks).
  if (
    url.hostname === "res.cloudinary.com" &&
    url.pathname.includes("/image/")
  ) {
    event.respondWith(
      caches.open(CARD_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok || response.type === "opaque") {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  // Cache-first for same-origin static chunks, fonts, and public assets.
  if (url.origin === self.location.origin) {
    const isImmutableStatic =
      url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/icons/") ||
      /\.(?:png|jpe?g|webp|svg|ico|woff2?|ttf|css|js|json)$/i.test(url.pathname);

    if (isImmutableStatic) {
      event.respondWith(
        caches.open(ASSET_CACHE).then(async (cache) => {
          const cached = await cache.match(request);
          if (cached) return cached;
          try {
            const response = await fetch(request);
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          } catch {
            const shellMatch = await caches.match(request);
            return shellMatch || Response.error();
          }
        })
      );
    }
  }
});

// Gentle background message handler to warm card portrait cache while online.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "CACHE_CARDS" || !Array.isArray(data.urls)) return;

  event.waitUntil(
    (async () => {
      const cache = await caches.open(CARD_CACHE);
      const batchSize = 4;
      for (let i = 0; i < data.urls.length; i += batchSize) {
        const batch = data.urls.slice(i, i + batchSize);
        await Promise.allSettled(
          batch.map(async (u) => {
            if (typeof u !== "string") return;
            const existing = await cache.match(u);
            if (existing) return;
            const res = await fetch(u, { mode: "cors" });
            if (res.ok) await cache.put(u, res);
          })
        );
      }
    })()
  );
});
