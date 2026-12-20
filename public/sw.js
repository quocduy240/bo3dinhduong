/* Service worker v4: đọc lại bài đã xem khi mất mạng hoặc mạng chậm; tài nguyên tĩnh SWR. */
const STATIC = "bo3-static-v4";
const PAGES = "bo3-pages-v4";
const MAX_PAGES = 60;
const NET_TIMEOUT_MS = 4500;

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(keys.slice(0, keys.length - maxEntries).map((k) => cache.delete(k)));
}

async function fetchWithTimeout(request, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(["/", "/icon.svg", "/manifest.webmanifest"])));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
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

  // Trang điều hướng & API công khai: network-first có timeout 4.5s -> rơi về cache khi mạng yếu/mất mạng
  if (url.pathname.startsWith("/api/") || e.request.mode === "navigate") {
    e.respondWith(
      fetchWithTimeout(e.request, NET_TIMEOUT_MS)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            e.waitUntil(
              caches
                .open(PAGES)
                .then((c) => c.put(e.request, copy))
                .then(() => trimCache(PAGES, MAX_PAGES)),
            );
          }
          return res;
        })
        .catch(() =>
          caches.match(e.request).then((hit) => hit || (e.request.mode === "navigate" ? caches.match("/") : Response.error())),
        ),
    );
    return;
  }

  // Tài nguyên tĩnh: Stale-While-Revalidate (trả ngay từ cache và cập nhật nền)
  if (/\.(js|css|svg|jpe?g|png|webp|woff2)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(e.request);
        const networkPromise = fetch(e.request)
          .then((res) => {
            if (res.ok) cache.put(e.request, res.clone());
            return res;
          })
          .catch(() => hit);
        if (hit) {
          e.waitUntil(networkPromise);
          return hit;
        }
        return networkPromise;
      }),
    );
  }
});

