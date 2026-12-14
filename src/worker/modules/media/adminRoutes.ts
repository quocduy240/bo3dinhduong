import { Hono } from "hono";
import type { AppBindings } from "../../core/env";
import { requireAdmin } from "../../core/http/auth";
import { rateLimit } from "../../core/http/rateLimit";
import { AppError } from "../../core/errors";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;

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
  });
