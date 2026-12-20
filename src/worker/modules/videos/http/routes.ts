import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../../../core/env";
import { AppError } from "../../../core/errors";
import { cached, cachedJson, invalidatePrefix, withEdgeCache } from "../../../core/http/cache";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { container, syncConfig } from "../../../container";
import { syncChannel } from "../application/syncChannel";
import { listAllVideosForAdmin, updateVideoForAdmin } from "../application/manageVideos";
import { TOPICS, type Topic } from "@shared/contracts";

const topicSchema = z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]]);
const youtubeIdSchema = z.string().regex(/^[A-Za-z0-9_-]{6,20}$/);
const patchVideoSchema = z.object({
  topic: topicSchema.optional(),
  pinned: z.boolean().optional(),
  status: z.enum(["published", "pending", "hidden"]).optional(),
  startSeconds: z.number().int().min(0).max(86400).optional(),
  isBo3: z.boolean().optional(),
  nearProductAllowed: z.boolean().optional(),
});

export const videoRoutes = new Hono<AppBindings>()
  .get("/latest", async (c) => {
    const limit = Math.min(Number(c.req.query("limit") ?? 8) || 8, 24);
    return withEdgeCache(c, { cacheControl: "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600" }, async () => {
      const data = await cached(c.env.CACHE, `videos:latest:${limit}`, 1800, () => container(c.env).videos.latest(limit), c);
      return cachedJson(c, data, { maxAge: 300, sMaxAge: 1800, swr: 3600 });
    });
  })
  .get("/", async (c) => {
    const topic = topicSchema.catch("bo3").parse(c.req.query("topic"));
    const limit = Math.min(Number(c.req.query("limit") ?? 6) || 6, 24);
    return withEdgeCache(c, { cacheControl: "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600" }, async () => {
      const data = await cached(
        c.env.CACHE,
        `videos:${topic}:${limit}`,
        1800,
        () => container(c.env).videos.byTopic(topic, limit, { nearProduct: false }),
        c,
      );
      return cachedJson(c, data, { maxAge: 300, sMaxAge: 1800, swr: 3600 });
    });
  })
  .post("/sync", rateLimit(5, "sync"), requireAdmin, async (c) => {
    const { feed, videos } = container(c.env);
    const result = await syncChannel(feed, videos, syncConfig(c.env));
    await Promise.all([
      invalidatePrefix(c.env.CACHE, "videos:"),
      invalidatePrefix(c.env.CACHE, "articles:one:"),
      c.env.CACHE.delete("seo:videos"),
      c.env.CACHE.delete("search:corpus:v1"),
    ]);
    return c.json(result);
  });

export const adminVideoRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => c.json(await listAllVideosForAdmin(container(c.env).videos)))
  .patch("/:youtubeId", async (c) => {
    const id = youtubeIdSchema.safeParse(c.req.param("youtubeId"));
    if (!id.success) throw new AppError("VALIDATION", "Mã YouTube không hợp lệ");
    const body = patchVideoSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw new AppError("VALIDATION", body.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const updated = await updateVideoForAdmin(container(c.env).videos, id.data, body.data);
    await Promise.all([
      invalidatePrefix(c.env.CACHE, "videos:"),
      invalidatePrefix(c.env.CACHE, "articles:one:"),
      c.env.CACHE.delete("seo:videos"),
      c.env.CACHE.delete("search:corpus:v1"),
    ]);
    return c.json(updated);
  });
