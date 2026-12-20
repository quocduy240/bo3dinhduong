import type { Context } from "hono";
import type { AppBindings } from "../env";

/** Chống thundering herd trong cùng isolate khi nhiều yêu cầu cùng miss KV đồng thời. */
const inFlight = new Map<string, Promise<unknown>>();

/** Chạy tác vụ nền bằng Cloudflare waitUntil mà không lỗi khi chạy unit test không có executionCtx. */
export function runBg(c: Context<AppBindings> | undefined, task: Promise<unknown>): void {
  const safeTask = task.catch(() => undefined);
  if (!c) {
    void safeTask;
    return;
  }
  try {
    c.executionCtx.waitUntil(safeTask);
  } catch {
    void safeTask;
  }
}

/** Nhận diện môi trường xem trước / Vite dev để tránh cache HTML/API khi đang phát triển. */
export function isDevPreviewContext(c: Context<AppBindings>): boolean {
  const reqUrl = new URL(c.req.url);
  const hostHeader = (c.req.header("host") ?? "").toLowerCase();
  const forwardedHost = (c.req.header("x-forwarded-host") ?? "").toLowerCase();
  const isPreviewHost =
    reqUrl.hostname.endsWith(".run.app") ||
    hostHeader.includes(".run.app") ||
    forwardedHost.includes(".run.app");
  const isLocalViteDev =
    (reqUrl.hostname === "localhost" || reqUrl.hostname === "127.0.0.1") &&
    reqUrl.port !== "";
  return isPreviewHost || isLocalViteDev;
}

/** Tính ETag yếu siêu nhanh (FNV-1a) cho phản hồi JSON/XML để hỗ trợ 304 Not Modified ở edge & trình duyệt. */
export function weakEtag(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i += 1) {
    const code = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193);
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b);
  }
  return `W/"${(h1 >>> 0).toString(36)}-${(h2 >>> 0).toString(36)}-${payload.length.toString(36)}"`;
}

export function etagHit(ifNoneMatch: string | undefined, etag: string): boolean {
  if (!ifNoneMatch) return false;
  const clean = (s: string) => s.trim().replace(/^W\//i, "");
  const target = clean(etag);
  return ifNoneMatch.split(",").some((part) => clean(part) === target || part.trim() === "*");
}

/** Lấy Cloudflare Edge Cache (caches.default) an toàn (trả undefined trong môi trường Node/Vitest). */
export function getEdgeCache(): Cache | undefined {
  return typeof caches !== "undefined" ? (caches as unknown as { default?: Cache }).default : undefined;
}

export function buildEdgeCacheKey(c: Context<AppBindings>, suffix = ""): Request {
  const u = new URL(c.req.url);
  if (suffix) u.searchParams.set("__ck", suffix);
  return new Request(u.toString(), { method: "GET" });
}

/**
 * Cache đọc qua KV kèm:
 * - Gộp yêu cầu song song (request coalescing) chống quá tải D1 khi hết hạn cache.
 * - Ghi KV bất đồng bộ qua waitUntil (nếu truyền Context) để trả phản hồi ngay không chờ KV write RTT.
 */
export async function cached<T>(
  kv: KVNamespace,
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
  c?: Context<AppBindings>,
): Promise<T> {
  try {
    const hit = await kv.get<T>(key, "json");
    if (hit !== null) return hit;
  } catch {
    /* KV lỗi tạm thời vẫn đọc thẳng nguồn dữ liệu */
  }

  const existing = inFlight.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const task = (async () => {
    const value = await load();
    const putPromise = kv
      .put(key, JSON.stringify(value), { expirationTtl: Math.max(60, ttlSeconds) })
      .catch(() => undefined);
    if (c) {
      runBg(c, putPromise);
    } else {
      await putPromise;
    }
    return value;
  })();

  inFlight.set(key, task);
  try {
    return await task;
  } finally {
    inFlight.delete(key);
  }
}

export interface EdgeJsonOptions {
  maxAge: number;
  sMaxAge?: number;
  swr?: number;
}

/** Trả JSON công khai có Cache-Control chuẩn Cloudflare Edge + ETag + 304 Not Modified. */
export function cachedJson(c: Context<AppBindings>, data: unknown, opts: EdgeJsonOptions): Response {
  const body = JSON.stringify(data);
  const etag = weakEtag(body);
  const sMaxAge = opts.sMaxAge ?? opts.maxAge * 2;
  const swr = opts.swr ?? Math.max(opts.maxAge * 4, 600);
  const cacheControl = isDevPreviewContext(c)
    ? "no-store"
    : `public, max-age=${opts.maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}`;

  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": cacheControl,
    ETag: etag,
    Vary: "Accept-Encoding",
  });

  if (etagHit(c.req.header("If-None-Match"), etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(body, { status: 200, headers });
}

/**
 * Bọc phản hồi GET công khai bằng Cloudflare Edge Cache (caches.default) ở tầng PoP.
 * Chỉ kích hoạt ở production (bỏ qua ở Vite dev / AI Studio preview và khi không có caches.default).
 */
export async function withEdgeCache(
  c: Context<AppBindings>,
  opts: { cacheControl: string; suffix?: string },
  produce: () => Promise<Response>,
): Promise<Response> {
  const cache = getEdgeCache();
  const useEdge = Boolean(cache) && c.req.method === "GET" && !isDevPreviewContext(c);
  const cacheKey = useEdge ? buildEdgeCacheKey(c, opts.suffix) : null;

  if (useEdge && cache && cacheKey) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const etag = hit.headers.get("ETag");
      if (etag && etagHit(c.req.header("If-None-Match"), etag)) {
        return new Response(null, { status: 304, headers: hit.headers });
      }
      return hit;
    }
  }

  const res = await produce();
  if (!res.ok) return res;

  const out = new Response(res.body, res);
  if (isDevPreviewContext(c)) {
    out.headers.set("Cache-Control", "no-store");
    return out;
  }

  if (!out.headers.has("Cache-Control")) {
    out.headers.set("Cache-Control", opts.cacheControl);
  }
  if (useEdge && cache && cacheKey && out.status === 200) {
    runBg(c, cache.put(cacheKey, out.clone()));
  }
  return out;
}

export async function invalidatePrefix(kv: KVNamespace, prefix: string): Promise<void> {
  let cursor: string | undefined;
  do {
    const page: KVNamespaceListResult<unknown> = await kv.list({ prefix, cursor });
    await Promise.all(page.keys.map((k) => kv.delete(k.name)));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
}
