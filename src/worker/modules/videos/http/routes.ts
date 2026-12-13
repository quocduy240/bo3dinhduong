import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../../../core/env";
import { cached, invalidatePrefix } from "../../../core/http/cache";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { container, syncConfig } from "../../../container";
import { syncChannel } from "../application/syncChannel";
import { TOPICS, type Topic } from "@shared/contracts";

export const videoRoutes = new Hono<AppBindings>()
  .get("/latest", async (c) => {
    const limit = Math.min(Number(c.req.query("limit") ?? 8) || 8, 24);
    return c.json(await cached(c.env.CACHE, `videos:latest:${limit}`, 1800, () => container(c.env).videos.latest(limit)));
  })
  .get("/", async (c) => {
    const topic = z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]]).catch("bo3").parse(c.req.query("topic"));
    const limit = Math.min(Number(c.req.query("limit") ?? 6) || 6, 24);
    return c.json(await cached(c.env.CACHE, `videos:${topic}:${limit}`, 1800,
      () => container(c.env).videos.byTopic(topic, limit, { nearProduct: false })));
  })
  .post("/sync", rateLimit(5, "sync"), requireAdmin, async (c) => {
    const { feed, videos } = container(c.env);
    const result = await syncChannel(feed, videos, syncConfig(c.env));
    await invalidatePrefix(c.env.CACHE, "videos:");
    await invalidatePrefix(c.env.CACHE, "articles:one:");
    return c.json(result);
  });
