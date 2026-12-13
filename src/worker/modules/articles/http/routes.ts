import { Hono } from "hono";
import { z } from "zod";
import { TOPICS, type Topic } from "@shared/contracts";
import { slugify } from "@shared/text";
import type { AppBindings } from "../../../core/env";
import { AppError } from "../../../core/errors";
import { cached, invalidatePrefix } from "../../../core/http/cache";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { getArticle, listArticles } from "../application/useCases";
import { container } from "../../../container";

const topicSchema = z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]]);
const upsertSchema = z.object({
  title: z.string().min(5).max(160),
  slug: z.string().max(96).optional(),
  excerpt: z.string().max(300),
  topic: topicSchema,
  isPillar: z.boolean().default(false),
  contentHtml: z.string().min(20),
  coverUrl: z.string().url().nullable().default(null),
  healthSensitive: z.boolean().default(false),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const articleRoutes = new Hono<AppBindings>()
  .get("/", async (c) => {
    const q = z.object({ topic: topicSchema.optional(), limit: z.coerce.number().optional(), cursor: z.string().optional() })
      .safeParse(c.req.query());
    if (!q.success) throw new AppError("VALIDATION", "Tham số không hợp lệ");
    const { articles } = container(c.env);
    const key = `articles:list:${q.data.topic ?? "all"}:${q.data.limit ?? 12}:${q.data.cursor ?? ""}`;
    return c.json(await cached(c.env.CACHE, key, 300, () => listArticles(articles, q.data)));
  })
  .get("/:slug", async (c) => {
    const slug = c.req.param("slug");
    const { articles, videoQuery } = container(c.env);
    return c.json(await cached(c.env.CACHE, `articles:one:${slug}`, 300, () => getArticle(articles, videoQuery, slug)));
  })
  .put("/", rateLimit(30, "admin"), requireAdmin, async (c) => {
    const body = upsertSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw new AppError("VALIDATION", body.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const { articles } = container(c.env);
    const saved = await articles.upsert({ ...body.data, slug: body.data.slug || slugify(body.data.title) });
    await invalidatePrefix(c.env.CACHE, "articles:");
    return c.json({ slug: saved.slug, status: saved.status });
  });
