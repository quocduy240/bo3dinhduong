import { Hono } from "hono";
import { LIBRARY_MEDIA_KEY_SET } from "@shared/libraryMedia";
import type { AppBindings } from "../../core/env";
import { etagHit } from "../../core/http/cache";
import { acceptsWebp, buildMediaCacheKey, parseMediaKey, webpSiblingKey } from "./negotiation";

const ASSET_CACHE_CONTROL = "public, max-age=2592000, stale-while-revalidate=86400";
const R2_CACHE_CONTROL = "public, max-age=31536000, immutable";

function isImageResponse(res: Response, expectedPrefix: string): boolean {
  if (!res.ok) return false;
  const ct = (res.headers.get("Content-Type") ?? "").toLowerCase();
  return ct.startsWith(expectedPrefix);
}

/**
 * Ảnh lưu trên R2 hoặc static assets (public/img), phục vụ qua Worker kèm Edge Cache.
 * - Ưu tiên đọc trực tiếp từ R2 (MEDIA) kèm 304 Not Modified theo ETag.
 * - Ảnh minh hoạ Thư viện (img/library/*.webp) tự động lưu bản sao vào R2 ở lần tải đầu tiên.
 * - Tự động trả bản .webp nhẹ hơn khi trình duyệt gửi Accept: image/webp (giữ nguyên URL .jpg cho SEO/Zalo/D1).
 */
export const mediaRoutes = new Hono<AppBindings>().get("/*", async (c) => {
  const key = parseMediaKey(c.req.path.replace(/^\/media\//, ""));
  if (!key) return c.notFound();

  const webpKey = webpSiblingKey(key);
  const canNegotiate = webpKey !== null;
  const wantWebp = canNegotiate && acceptsWebp(c.req.header("Accept")) && c.req.query("orig") !== "1";

  const cache = typeof caches !== "undefined" ? (caches as unknown as { default?: Cache }).default : undefined;
  const cacheKey = buildMediaCacheKey(c.req.url, wantWebp);
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      const hitEtag = hit.headers.get("ETag");
      if (hitEtag && etagHit(c.req.header("If-None-Match"), hitEtag)) {
        return new Response(null, { status: 304, headers: hit.headers });
      }
      return hit;
    }
  }

  const runBackground = (task: Promise<unknown>) => {
    try {
      c.executionCtx.waitUntil(task);
    } catch {
      /* Môi trường kiểm thử không có executionCtx: bỏ qua lỗi nền */
      void task.catch(() => undefined);
    }
  };

  const cachePut = (res: Response) => {
    if (!cache) return;
    runBackground(cache.put(cacheKey, res.clone()));
  };

  // 1) Ưu tiên ảnh lưu trên R2 (giữ nguyên ảnh mới nhất nếu quản trị đã thay hoặc đã đồng bộ lên R2)
  const obj = typeof c.env.MEDIA?.get === "function" ? await c.env.MEDIA.get(key) : null;
  if (obj) {
    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set("ETag", obj.httpEtag);
    headers.set("Cache-Control", R2_CACHE_CONTROL);
    headers.set("X-Content-Type-Options", "nosniff");
    if (canNegotiate) headers.set("Vary", "Accept");
    if (obj.httpEtag && etagHit(c.req.header("If-None-Match"), obj.httpEtag)) {
      runBackground(Promise.resolve(obj.body?.cancel?.()));
      return new Response(null, { status: 304, headers });
    }
    const res = new Response(obj.body, { headers });
    cachePut(res);
    return res;
  }

  // 2) Dự phòng từ static assets (public/): ưu tiên bản .webp nếu trình duyệt hỗ trợ và bản .webp tồn tại thật
  if (wantWebp && webpKey) {
    const webpRes = await c.env.ASSETS.fetch(new Request(new URL(`/${webpKey}`, c.req.url)));
    if (isImageResponse(webpRes, "image/webp")) {
      const headers = new Headers(webpRes.headers);
      headers.set("Content-Type", "image/webp");
      headers.set("Cache-Control", ASSET_CACHE_CONTROL);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Vary", "Accept");
      const res = new Response(webpRes.body, { status: 200, headers });
      cachePut(res);
      return res;
    }
  }

  const origRes = await c.env.ASSETS.fetch(new Request(new URL(`/${key}`, c.req.url)));
  if (!isImageResponse(origRes, "image/")) {
    return c.notFound();
  }

  const contentType = origRes.headers.get("Content-Type") || "image/webp";
  const shouldAutoSeedR2 = LIBRARY_MEDIA_KEY_SET.has(key) && typeof c.env.MEDIA?.put === "function";

  if (shouldAutoSeedR2) {
    const bytes = await origRes.arrayBuffer();
    const putTask = c.env.MEDIA.put(key, bytes.slice(0), {
      httpMetadata: { contentType, cacheControl: R2_CACHE_CONTROL },
      customMetadata: { source: "library-illustration" },
    });
    runBackground(putTask);
    const headers = new Headers({
      "Content-Type": contentType,
      "Cache-Control": R2_CACHE_CONTROL,
      "X-Content-Type-Options": "nosniff",
    });
    const res = new Response(bytes, { status: 200, headers });
    cachePut(res);
    return res;
  }

  const headers = new Headers(origRes.headers);
  headers.set("Cache-Control", ASSET_CACHE_CONTROL);
  headers.set("X-Content-Type-Options", "nosniff");
  if (canNegotiate) headers.set("Vary", "Accept");
  const res = new Response(origRes.body, { status: 200, headers });
  cachePut(res);
  return res;
});
