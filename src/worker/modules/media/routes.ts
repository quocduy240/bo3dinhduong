import { Hono } from "hono";
import type { AppBindings } from "../../core/env";
import { acceptsWebp, buildMediaCacheKey, parseMediaKey, webpSiblingKey } from "./negotiation";

const ASSET_CACHE_CONTROL = "public, max-age=2592000, stale-while-revalidate=86400";
const R2_CACHE_CONTROL = "public, max-age=31536000, immutable";

function isImageResponse(res: Response, expectedPrefix: string): boolean {
  if (!res.ok) return false;
  const ct = (res.headers.get("Content-Type") ?? "").toLowerCase();
  return ct.startsWith(expectedPrefix);
}

/**
 * Ảnh sản phẩm thật lưu trên R2 hoặc static assets (public/img), phục vụ qua Worker kèm Edge Cache.
 * Tự động trả bản .webp nhẹ hơn khi trình duyệt gửi Accept: image/webp (giữ nguyên URL .jpg cho SEO/Zalo/D1).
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
    if (hit) return hit;
  }

  const cachePut = (res: Response) => {
    if (!cache) return;
    try {
      c.executionCtx.waitUntil(cache.put(cacheKey, res.clone()));
    } catch {
      /* Môi trường kiểm thử không có executionCtx */
    }
  };

  // 1) Ưu tiên ảnh tải lên R2 (giữ nguyên ảnh mới nhất nếu quản trị đã thay trên R2)
  const obj = typeof c.env.MEDIA?.get === "function" ? await c.env.MEDIA.get(key) : null;
  if (obj) {
    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set("ETag", obj.httpEtag);
    headers.set("Cache-Control", R2_CACHE_CONTROL);
    headers.set("X-Content-Type-Options", "nosniff");
    if (canNegotiate) headers.set("Vary", "Accept");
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
  const headers = new Headers(origRes.headers);
  headers.set("Cache-Control", ASSET_CACHE_CONTROL);
  headers.set("X-Content-Type-Options", "nosniff");
  if (canNegotiate) headers.set("Vary", "Accept");
  const res = new Response(origRes.body, { status: 200, headers });
  cachePut(res);
  return res;
});
