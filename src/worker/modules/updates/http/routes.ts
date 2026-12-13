import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../../../core/env";
import { AppError } from "../../../core/errors";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { invalidatePrefix } from "../../../core/http/cache";
import { container } from "../../../container";
import { collectStudies } from "../application/collectStudies";
import { checkCompliance } from "../domain/compliance";

const decision = z.object({
  action: z.enum(["approve", "reject"]),
  summaryVi: z.string().min(20).max(600).optional(),
  updateParagraphVi: z.string().min(20).max(900).optional(),
  relatedArticleSlug: z.string().max(96).nullable().optional(),
  reason: z.string().max(300).default(""),
});

/** Hàng chờ duyệt: mọi nội dung AI soạn chỉ lên trang khi quản trị bấm Duyệt. */
export const updateRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/queue", async (c) => c.json(await container(c.env).updates.pending()))
  .post("/run", rateLimit(3, "updates-run"), async (c) => c.json(await collectStudies(container(c.env))))
  .post("/queue/:id", async (c) => {
    const d = decision.safeParse(await c.req.json().catch(() => null));
    if (!d.success) throw new AppError("VALIDATION", "Dữ liệu duyệt không hợp lệ");
    const { updates } = container(c.env);
    const item = await updates.get(Number(c.req.param("id")));
    if (!item || item.status !== "pending") throw new AppError("NOT_FOUND", "Mục không còn trong hàng chờ");
    if (d.data.action === "reject") {
      await updates.reject(item.id, "admin", d.data.reason);
      return c.json({ ok: true });
    }
    const final = {
      ...item,
      summaryVi: d.data.summaryVi ?? item.summaryVi,
      updateParagraphVi: d.data.updateParagraphVi ?? item.updateParagraphVi,
      relatedArticleSlug: d.data.relatedArticleSlug === undefined ? item.relatedArticleSlug : d.data.relatedArticleSlug,
    };
    const check = checkCompliance(final.summaryVi, final.updateParagraphVi);
    if (!check.ok) throw new AppError("VALIDATION", `Chưa đạt tuân thủ: ${check.reasons.join("; ")}`);
    await updates.approve(final, "admin");
    await Promise.all([invalidatePrefix(c.env.CACHE, "articles:"), invalidatePrefix(c.env.CACHE, "refs:"), c.env.CACHE.delete("seo:sitemap")]);
    return c.json({ ok: true });
  });
