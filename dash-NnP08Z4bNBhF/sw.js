/* Network first. state.enc is never cached. A slow network used to lose to a 2.5s race and serve a stale shell. */
const CACHE = "dash-shell-v12-live";
const SHELL = ["./","index.html","desktop.html","car.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","icon-maskable-192.png","icon-maskable-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.filter(s => s !== "car.html" && s !== "desktop.html"))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k!==CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.pathname.endsWith("state.enc") || u.search.includes("state.enc")) {
    e.respondWith(fetch(e.request, {cache: "no-store"}));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, {cache: "no-cache"}).then(r => {
      if (r.ok && SHELL.some(s => u.pathname.endsWith(s.replace("./","")) || u.pathname.endsWith("/"))) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match("index.html")))
  );
});
