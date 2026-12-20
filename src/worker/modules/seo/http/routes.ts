import { Hono } from "hono";
import type { AppBindings } from "../../../core/env";
import { cached, etagHit, weakEtag, withEdgeCache } from "../../../core/http/cache";

const STATIC = ["", "kien-thuc", "thu-vien-tai-lieu", "video", "so-do", "lap-lich", "cach-bien-soan"];

export const seoRoutes = new Hono<AppBindings>()
  .get("/robots.txt", (c) =>
    c.text(
      c.env.APP_ENV === "production"
        ? `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: ${c.env.SITE_URL}/sitemap.xml\n`
        : "User-agent: *\nDisallow: /\n",
      200,
      { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    ),
  )
  .get("/sitemap.xml", async (c) =>
    withEdgeCache(c, { cacheControl: "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" }, async () => {
      const xml = await cached(
        c.env.CACHE,
        "seo:sitemap",
        3600,
        async () => {
          const { results } = await c.env.DB
            .prepare("SELECT slug, updated_at FROM articles WHERE status='published' ORDER BY updated_at DESC")
            .all<{ slug: string; updated_at: string }>();
          const urls = [
            ...STATIC.map((p) => `<url><loc>${c.env.SITE_URL}/${p}</loc></url>`),
            ...results.map((r) => `<url><loc>${c.env.SITE_URL}/bai-viet/${r.slug}</loc><lastmod>${r.updated_at.slice(0, 10)}</lastmod></url>`),
          ];
          return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`;
        },
        c,
      );
      const etag = weakEtag(xml);
      const headers = new Headers({
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400",
        ETag: etag,
      });
      if (etagHit(c.req.header("If-None-Match"), etag)) {
        return new Response(null, { status: 304, headers });
      }
      return new Response(xml, { status: 200, headers });
    }),
  );
