import { Hono } from "hono";
import type { AppBindings } from "../../core/env";
import { normalizeVi } from "@shared/text";

/** Tìm kiếm toàn văn bằng D1 FTS5 (bảng ảo articles_fts), hỗ trợ gõ không dấu. */
export const searchRoutes = new Hono<AppBindings>().get("/", async (c) => {
  const raw = (c.req.query("q") ?? "").slice(0, 80);
  const terms = normalizeVi(raw).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((t) => t.length > 1);
  if (!terms.length) return c.json([]);
  const match = terms.map((t) => `${t}*`).join(" ");
  const { results } = await c.env.DB
    .prepare(`SELECT a.slug, a.title, a.topic, snippet(articles_fts, 2, '<mark>', '</mark>', '…', 16) AS snippet
              FROM articles_fts JOIN articles a ON a.id = articles_fts.rowid
              WHERE articles_fts MATCH ?1 AND a.status='published' ORDER BY rank LIMIT 10`)
    .bind(match).all();
  return c.json(results);
});
