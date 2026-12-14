import { Hono } from "hono";
import { LIBRARY_MEDIA_KEYS } from "@shared/libraryMedia";
import type { AppBindings } from "../../core/env";
import { requireAdmin } from "../../core/http/auth";
import { rateLimit } from "../../core/http/rateLimit";
import { AppError } from "../../core/errors";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;
const R2_IMMUTABLE = "public, max-age=31536000, immutable";

/** Tải ảnh lên R2 từ trình soạn thảo (chỉ quản trị). Trả đường dẫn /media/... dùng ngay trong bài. */
export const adminMediaRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(30, "upload"), requireAdmin)
  .post("/", async (c) => {
    const form = await c.req.formData().catch(() => null);
    const file = form?.get("file") as unknown;
    if (!(file instanceof File)) throw new AppError("VALIDATION", "Thiếu tệp ảnh");
    const ext = TYPES[file.type];
    if (!ext) throw new AppError("VALIDATION", "Chỉ nhận ảnh JPG, PNG hoặc WebP");
    if (file.size > MAX) throw new AppError("VALIDATION", "Ảnh lớn hơn 5 MB");
    const d = new Date();
    const mark = form?.get("wm") === "1" ? "-wm" : ""; // ảnh đã in dấu ấn: giao diện không phủ thêm lớp chữ
    const key = `img/up/${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID().slice(0, 12)}${mark}.${ext}`;
    await c.env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
    return c.json({ url: `/media/${key}` }, 201);
  })
  .post("/sync-library", async (c) => {
    const force = c.req.query("force") === "1";
    const synced: string[] = [];
    const skipped: string[] = [];
    for (const key of LIBRARY_MEDIA_KEYS) {
      if (!force) {
        const existing = await c.env.MEDIA.head(key);
        if (existing) {
          skipped.push(key);
          continue;
        }
      }
      const asset = await c.env.ASSETS.fetch(new Request(new URL(`/${key}`, c.req.url)));
      const ct = (asset.headers.get("Content-Type") ?? "").toLowerCase();
      if (!asset.ok || !ct.startsWith("image/")) continue;
      await c.env.MEDIA.put(key, await asset.arrayBuffer(), {
        httpMetadata: { contentType: ct, cacheControl: R2_IMMUTABLE },
        customMetadata: { source: "library-illustration" },
      });
      synced.push(key);
    }
    return c.json({ synced, skipped, total: LIBRARY_MEDIA_KEYS.length }, 200, { "Cache-Control": "no-store" });
  });
