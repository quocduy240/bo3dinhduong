import { Hono } from "hono";
import type { AppBindings } from "../../../core/env";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { container } from "../../../container";
import { staleCutoffSqlite } from "../domain/linkAudit";
import { runMonthlyHealthCheck } from "../application/runMonthlyCheck";

/** Cảnh báo link hỏng và bài viết quá 12 tháng cho /admin. */
export const healthRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => {
    const summary = await container(c.env).health.getSummary(staleCutoffSqlite());
    return c.json(summary);
  })
  .post("/run", rateLimit(3, "health-run"), async (c) => {
    const { health, prober } = container(c.env);
    const run = await runMonthlyHealthCheck(health, prober);
    const summary = await health.getSummary(staleCutoffSqlite());
    return c.json({ run, summary });
  });
