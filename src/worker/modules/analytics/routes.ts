import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../../core/env";

/**
 * Đo lường không cookie, không lưu IP: Workers Analytics Engine.
 * Sự kiện chính: lượt đọc bài, lượt bấm "Được tư vấn", lượt phát video, độ sâu đọc.
 */
const event = z.object({
  name: z.enum(["page_view", "consult_click", "consult_intent", "zalo_open", "copy_question", "sponsor_copy", "contact_reveal", "call_click", "video_play", "read_depth", "search"]),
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
  return c.body(null, 204);
});
