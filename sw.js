const CACHE = "classhub-v17";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./style.css?v=17",
  "./ai-study.js?v=17",
  "./app.js?v=17",
  "./config.js",
  "./preview-data.js",
  "./icons/icon-192x192.png",
  "./icons/icon-512x512.png",
  "./assets/study-hero.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(STATIC_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Never cache API endpoints, Supabase Auth, or Supabase REST database queries.
  if (
    url.pathname.startsWith("/api/") ||
    (url.hostname.includes("supabase.co") && !url.pathname.includes("/storage/v1/object"))
  ) {
    return;
  }

  // Cache Supabase Storage files (PDFs, slides) after first open for offline reading.
  if (url.hostname.includes("supabase.co") && url.pathname.includes("/storage/v1/object")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          return new Response("Offline — open this document once online to save it for offline reading.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
        }
      })
    );
    return;
  }

  // Network-first for HTML navigations and same-origin JS/CSS so updates arrive promptly.
  if (req.mode === "navigate" || (url.origin === self.location.origin && /\.(html|js|css)$/.test(url.pathname))) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || (req.mode === "navigate" ? caches.match("./index.html") : Response.error())))
    );
    return;
  }

  // Cache-first for static images, icons, and fonts.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && (url.origin === self.location.origin || url.hostname.includes("fonts."))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});