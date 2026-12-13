import { Hono } from "hono";
import type { GlossaryTerm } from "@shared/contracts";
import type { AppBindings } from "../../core/env";
import { cached } from "../../core/http/cache";

export const glossaryRoutes = new Hono<AppBindings>().get("/", async (c) =>
  c.json(await cached(c.env.CACHE, "glossary:all", 86400, async (): Promise<GlossaryTerm[]> => {
    const { results } = await c.env.DB.prepare("SELECT term, definition FROM glossary ORDER BY length(term) DESC").all<GlossaryTerm>();
    return results;
  })),
);
