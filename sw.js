const CACHE = "classhub-v15";
const ASSETS = ["./","./index.html","./style.css","./manifest.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if(e.request.url.includes("supabase") || e.request.url.includes("google")) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});