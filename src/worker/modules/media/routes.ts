import { Hono } from "hono";
import type { AppBindings } from "../../core/env";

/** Ảnh sản phẩm thật lưu trên R2, phục vụ qua Worker kèm Cache API ở edge (cache 1 năm, ảnh đổi thì đổi tên file). */
export const mediaRoutes = new Hono<AppBindings>().get("/*", async (c) => {
  const key = c.req.path.replace(/^\/media\//, "");
  if (!/^[\w\-/]+\.(jpe?g|png|webp|avif|svg)$/i.test(key)) return c.notFound();
  const cache = (caches as unknown as { default: Cache }).default;
  const hit = await cache.match(c.req.raw);
  if (hit) return hit;
  const obj = await c.env.MEDIA.get(key);
  // Chưa tải lên R2: lấy từ static assets (public/) để bản khởi đầu vẫn chạy
  if (!obj) return c.env.ASSETS.fetch(new Request(new URL(`/${key}`, c.req.url)));
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("ETag", obj.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  const res = new Response(obj.body, { headers });
  c.executionCtx.waitUntil(cache.put(c.req.raw, res.clone()));
  return res;
});
