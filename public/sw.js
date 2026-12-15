/* Service worker: đọc lại bài đã xem khi mất mạng; ảnh và tài nguyên tĩnh cache lâu dài. */
const STATIC = "bo3-static-v3", PAGES = "bo3-pages-v3";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(STATIC).then((c) => c.addAll(["/", "/icon.svg"]))); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (
    url.pathname === "/admin" ||
    url.pathname.startsWith("/admin/") ||
    url.pathname.startsWith("/api/admin") ||
    url.pathname.startsWith("/diagrams/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/node_modules/")
  ) return;
  if (url.pathname.startsWith("/api/") || e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(PAGES).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("/"))));
    return;
  }
  if (/\.(js|css|svg|jpe?g|png|webp|woff2)$/.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(e.request, copy)); }
      return res;
    })));
  }
});
