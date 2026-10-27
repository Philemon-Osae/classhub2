const CACHE = "classhub-v13";
const ASSETS = ["./","./index.html","./style.css","./config.js","./app.js","./manifest.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))) .then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if(e.request.url.includes("supabase") || e.request.url.includes("gview") || e.request.url.includes("google")) return;
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(res=>{
      return caches.open(CACHE).then(c=>{c.put(e.request, res.clone()); return res;});
    }).catch(()=> caches.match("./index.html")))
  );
});