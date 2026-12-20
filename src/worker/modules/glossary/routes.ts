import { Hono } from "hono";
import type { GlossaryTerm } from "@shared/contracts";
import type { AppBindings } from "../../core/env";
import { cached, cachedJson, withEdgeCache } from "../../core/http/cache";

export const glossaryRoutes = new Hono<AppBindings>().get("/", async (c) =>
  withEdgeCache(c, { cacheControl: "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" }, async () => {
    const data = await cached(
      c.env.CACHE,
      "glossary:all",
      86400,
      async (): Promise<GlossaryTerm[]> => {
        const { results } = await c.env.DB.prepare("SELECT term, definition FROM glossary ORDER BY length(term) DESC").all<GlossaryTerm>();
        return results;
      },
      c,
    );
    return cachedJson(c, data, { maxAge: 3600, sMaxAge: 86400, swr: 86400 });
  }),
);
