// Keeps the site working offline. Pages and values always try the network first,
// so people never get stuck on old values; pictures load from cache and refresh in the background.
const C = "acx-v3";
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(["./", "index.html", "logo.png?v=2", "icon-192.png"])).catch(() => {}));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  if (same && /\.mp3$/.test(u.pathname)) return; // let the browser stream music normally
  if (same && /\.(webp|png)$/.test(u.pathname)) {
    e.respondWith(caches.open(C).then(c => c.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  if (same || u.hostname === "docs.google.com") {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(C).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then(hit => hit || (r.mode === "navigate" ? caches.match("index.html") : Response.error()))));
  }
});
