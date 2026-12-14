import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../../core/env";
import { requireAdmin } from "../../core/http/auth";
import { rateLimit } from "../../core/http/rateLimit";
import { getInsightsSnapshot, recordInsightEvent } from "./insights";

/**
 * Đo lường không cookie, không lưu IP: Workers Analytics Engine + tổng hợp nhanh KV cho /admin.
 * Sự kiện chính: lượt đọc bài, lượt bấm "Được tư vấn", lượt phát video, độ sâu đọc, lập lịch Bộ 3.
 */
const event = z.object({
  name: z.enum([
    "page_view",
    "consult_click",
    "consult_intent",
    "zalo_open",
    "copy_question",
    "sponsor_copy",
    "contact_reveal",
    "call_click",
    "video_play",
    "read_depth",
    "search",
    "planner_complete",
    "authenticity_check",
  ]),
  path: z.string().max(200),
  label: z.string().max(120).default(""),
  value: z.number().min(0).max(100000).default(0),
});

export const analyticsRoutes = new Hono<AppBindings>().post("/", async (c) => {
  const e = event.safeParse(await c.req.json().catch(() => null));
  if (!e.success) return c.body(null, 204);
  c.env.ANALYTICS?.writeDataPoint({
    blobs: [e.data.name, e.data.path, e.data.label, c.req.header("CF-IPCountry") ?? ""],
    doubles: [e.data.value],
    indexes: [e.data.name],
  });
  const bg = recordInsightEvent(c.env.CACHE, {
    name: e.data.name,
    path: e.data.path,
    label: e.data.label,
  });
  try {
    c.executionCtx.waitUntil(bg);
  } catch {
    await bg;
  }
  return c.body(null, 204);
});

/** Bảng tổng hợp nhu cầu độc giả & chuyển đổi cho /admin (không lưu IP, không cookie). */
export const adminInsightsRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => {
    const snap = await getInsightsSnapshot(c.env.CACHE);
    return c.json(snap, 200, { "Cache-Control": "no-store" });
  });
