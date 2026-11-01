const CACHE = "classhub-v14";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icons/icon-192x192.png", "./icons/icon-512x512.png", "./style.css?v=14"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting(); // force update immediately
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE).map(k => caches.delete(k))
    ))
  );
  self.clients.claim(); // take control of all tabs
});

self.addEventListener("fetch", e => {
  const url = e.request.url;

  // 1. Cache Supabase PDFs for offline reading
  if(url.includes('supabase.co/storage/v1/object')){
    e.respondWith(
      caches.open(CACHE).then(async cache => {
        const cached = await cache.match(e.request);
        if(cached) return cached;
        try {
          const res = await fetch(e.request);
          if(res.ok) cache.put(e.request, res.clone());
          return res;
        } catch {
          return cached || new Response("Offline - open this file once with internet to cache it", {status: 503, headers: {"Content-Type":"text/plain"}});
        }
      })
    );
    return;
  }

  // 2. For everything else - cache first, network fallback, offline fallback to index.html
  e.respondWith(
    caches.match(e.request).then(cached => {
      return cached || fetch(e.request).catch(() => caches.match("./index.html"));
    })
  );
});