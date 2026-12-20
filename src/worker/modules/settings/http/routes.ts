// src/worker/modules/settings/http/routes.ts
import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../../../core/env";
import { AppError } from "../../../core/errors";
import { accessEmail, requireAdmin } from "../../../core/http/auth";
import { cached, cachedJson, invalidatePrefix, withEdgeCache } from "../../../core/http/cache";
import { rateLimit } from "../../../core/http/rateLimit";
import { D1SettingsRepository } from "../infrastructure/d1SettingsRepository";
import { getPublicSettings, getSettings, updateSettings } from "../application/useCases";

const text = (max: number) => z.string().trim().max(max);
const schema = z.object({
  watermark: z.object({ enabled: z.boolean(), text: text(30).min(1, "Chữ dấu ấn không được trống"), burnInUploads: z.boolean() }),
  sponsor: z.object({
    enabled: z.boolean(),
    bankName: text(60),
    bankBin: z.string().trim().regex(/^(\d{6})?$/, "Mã BIN ngân hàng gồm 6 chữ số"),
    accountName: text(80),
    accountNumber: z.string().trim().regex(/^(\d{6,19})?$/, "Số tài khoản gồm 6 đến 19 chữ số"),
    transferNote: text(25),
    paypalEmail: z.union([z.literal(""), z.string().trim().email("Email PayPal không hợp lệ")]),
    message: text(1500),
  }),
  contact: z.object({
    enabled: z.boolean(),
    zalo: z.string().trim().regex(/^(0\d{9})?$/, "Số Zalo gồm 10 chữ số, bắt đầu bằng 0"),
    email: z.union([z.literal(""), z.string().trim().email("Email không hợp lệ")]),
    intro: text(800),
  }),
  videos: z.object({
    enabled: z.boolean(),
    heading: text(160),
    intro: text(800),
    channelBlurb: text(400).default(""),
    items: z.array(z.object({
      youtubeId: z.string().trim().regex(/^[\w-]{11}$/, "Mã video YouTube gồm 11 ký tự"),
      title: text(200),
      topic: text(80).default(""),
      highlight: text(160).default(""),
      duration: z.string().trim().regex(/^(\d{1,2}(:\d{2}){1,2})?$/, "Thời lượng dạng 41:10 hoặc 1:57:01"),
      summary: text(1000),
      chaptersText: text(12000),
      expandedText: text(8000),
    })).max(12, "Tối đa 12 video"),
  }),
});

const repo = (env: AppBindings["Bindings"]) => new D1SettingsRepository(env.DB);

/** Công khai: dấu ấn, tài trợ, lời giới thiệu giao lưu. Không bao giờ có Zalo/email của Duy Vo. */
export const settingsRoutes = new Hono<AppBindings>()
  .get("/", async (c) =>
    withEdgeCache(c, { cacheControl: "public, max-age=120, s-maxage=300, stale-while-revalidate=1800" }, async () => {
      const data = await cached(c.env.CACHE, "settings:public", 300, () => getPublicSettings(repo(c.env)), c);
      return cachedJson(c, data, { maxAge: 120, sMaxAge: 300, swr: 1800 });
    }),
  );

export const adminSettingsRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => c.json(await getSettings(repo(c.env)), 200, { "Cache-Control": "no-store" }))
  .put("/", async (c) => {
    const p = schema.safeParse(await c.req.json().catch(() => null));
    if (!p.success) throw new AppError("VALIDATION", p.error.issues[0]?.message ?? "Dữ liệu cài đặt không hợp lệ");
    const actor = (await accessEmail(c)) ?? "admin-token";
    const saved = await updateSettings(repo(c.env), p.data, actor);
    await invalidatePrefix(c.env.CACHE, "settings:");
    return c.json(saved, 200, { "Cache-Control": "no-store" });
  });
