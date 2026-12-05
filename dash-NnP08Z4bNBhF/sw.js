/* Cache the shell only. Never cache state.enc (live ciphertext). */
const CACHE = "dash-shell-v10-panels";
const SHELL = ["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","icon-maskable-192.png","icon-maskable-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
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
  /* network first, but never wait long: fall back to the cached shell so a reopen is instant */
  e.respondWith(
    Promise.race([
      fetch(e.request).then(r => {
        if (r.ok && SHELL.some(s => u.pathname.endsWith(s.replace("./","")) || u.pathname.endsWith("/"))) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 2500))
    ]).catch(() => caches.match(e.request).then(m => m || caches.match("index.html") || fetch(e.request)))
  );
});
