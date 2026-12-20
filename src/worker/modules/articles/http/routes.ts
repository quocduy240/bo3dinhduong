import { Hono } from "hono";
import { z } from "zod";
import { TOPICS, type Topic } from "@shared/contracts";
import { slugify } from "@shared/text";
import type { AppBindings } from "../../../core/env";
import { AppError } from "../../../core/errors";
import { cached, cachedJson, invalidatePrefix, withEdgeCache } from "../../../core/http/cache";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { getArticle, listAllArticlesForAdmin, listArticles } from "../application/useCases";
import { container } from "../../../container";

const topicSchema = z.enum(Object.keys(TOPICS) as [Topic, ...Topic[]]);
const safeCoverUrl = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v))
  .refine(
    (v) => v === null || /^https:\/\/[^\s"'<>]+$/.test(v) || /^\/(?!\/)[^\s"'<>]+$/.test(v),
    "Ảnh bìa phải là đường dẫn /media/... hoặc URL https:// hợp lệ",
  );

const upsertSchema = z.object({
  title: z.string().trim().min(5).max(160),
  slug: z.string().trim().max(96).optional(),
  excerpt: z.string().trim().max(300),
  topic: topicSchema,
  isPillar: z.boolean().default(false),
  contentHtml: z.string().min(20),
  coverUrl: safeCoverUrl,
  healthSensitive: z.boolean().default(false),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const articleRoutes = new Hono<AppBindings>()
  .get("/", async (c) => {
    const q = z.object({ topic: topicSchema.optional(), limit: z.coerce.number().optional(), cursor: z.string().optional() })
      .safeParse(c.req.query());
    if (!q.success) throw new AppError("VALIDATION", "Tham số không hợp lệ");
    return withEdgeCache(c, { cacheControl: "public, max-age=120, s-maxage=300, stale-while-revalidate=1800" }, async () => {
      const { articles } = container(c.env);
      const key = `articles:list:${q.data.topic ?? "all"}:${q.data.limit ?? 12}:${q.data.cursor ?? ""}`;
      const data = await cached(c.env.CACHE, key, 300, () => listArticles(articles, q.data), c);
      return cachedJson(c, data, { maxAge: 120, sMaxAge: 300, swr: 1800 });
    });
  })
  .get("/:slug", async (c) => {
    const slug = c.req.param("slug");
    return withEdgeCache(c, { cacheControl: "public, max-age=120, s-maxage=300, stale-while-revalidate=1800" }, async () => {
      const { articles, videoQuery } = container(c.env);
      const data = await cached(c.env.CACHE, `articles:one:${slug}`, 300, () => getArticle(articles, videoQuery, slug), c);
      return cachedJson(c, data, { maxAge: 120, sMaxAge: 300, swr: 1800 });
    });
  })
  .put("/", rateLimit(30, "admin"), requireAdmin, async (c) => {
    const body = upsertSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw new AppError("VALIDATION", body.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const slug = slugify(body.data.slug || body.data.title);
    if (!slug) throw new AppError("VALIDATION", "Slug không hợp lệ");
    const { articles } = container(c.env);
    const saved = await articles.upsert({ ...body.data, slug });
    await Promise.all([
      invalidatePrefix(c.env.CACHE, "articles:"),
      c.env.CACHE.delete("seo:sitemap"),
      c.env.CACHE.delete("seo:pillars"),
      c.env.CACHE.delete("search:corpus:v1"),
    ]);
    return c.json({ slug: saved.slug, status: saved.status });
  });

export const adminArticleRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => c.json(await listAllArticlesForAdmin(container(c.env).articles)));
