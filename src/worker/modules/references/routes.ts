import { Hono } from "hono";
import type { ReferenceDto, Topic, EvidenceLevel } from "@shared/contracts";
import type { AppBindings } from "../../core/env";
import { cached, cachedJson, withEdgeCache } from "../../core/http/cache";

interface Row { id: number; topic: Topic; kind: string; level: EvidenceLevel; year: number; authors: string; title: string; venue: string; summary_vi: string; url: string | null }

/** Thư viện tài liệu: module đơn giản (chỉ đọc) nên gộp truy vấn trong 1 file, vẫn theo hợp đồng chung. */
export const referenceRoutes = new Hono<AppBindings>().get("/", async (c) => {
  const topic = c.req.query("topic");
  const key = `refs:${topic ?? "all"}`;
  return withEdgeCache(c, { cacheControl: "public, max-age=600, s-maxage=3600, stale-while-revalidate=7200" }, async () => {
    const data = await cached(
      c.env.CACHE,
      key,
      3600,
      async (): Promise<ReferenceDto[]> => {
        const stmt = topic
          ? c.env.DB.prepare("SELECT * FROM refs WHERE topic = ?1 ORDER BY year DESC").bind(topic)
          : c.env.DB.prepare("SELECT * FROM refs ORDER BY year DESC");
        const { results } = await stmt.all<Row>();
        return results.map((r) => ({
          id: r.id, topic: r.topic, kind: r.kind, level: r.level, year: r.year, authors: r.authors,
          title: r.title, venue: r.venue, summaryVi: r.summary_vi, url: r.url,
        }));
      },
      c,
    );
    return cachedJson(c, data, { maxAge: 600, sMaxAge: 3600, swr: 7200 });
  });
});
