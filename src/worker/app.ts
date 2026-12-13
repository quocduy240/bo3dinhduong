import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppBindings } from "./core/env";
import { AppError, httpStatus } from "./core/errors";
import { securityHeaders } from "./core/http/security";
import { adminArticleRoutes, articleRoutes } from "./modules/articles/http/routes";
import { adminVideoRoutes, videoRoutes } from "./modules/videos/http/routes";
import { referenceRoutes } from "./modules/references/routes";
import { glossaryRoutes } from "./modules/glossary/routes";
import { searchRoutes } from "./modules/search/routes";
import { mediaRoutes } from "./modules/media/routes";
import { analyticsRoutes } from "./modules/analytics/routes";
import { seoRoutes } from "./modules/seo/http/routes";
import { embedRoutes } from "./modules/embed/http/routes";
import { prerenderArticle } from "./modules/seo/http/prerender";
import { updateRoutes } from "./modules/updates/http/routes";
import { healthRoutes } from "./modules/health/http/routes";

/**
 * Modular monolith: mỗi module tự chứa (domain → application → infrastructure → http)
 * và chỉ "cắm" vào đây bằng 1 dòng route. Thêm tính năng = thêm 1 thư mục module + 1 dòng.
 */
export function createApp() {
  const app = new Hono<AppBindings>();

  app.use("*", async (c, next) => {
    c.set("requestId", crypto.randomUUID());
    await next();
    c.res.headers.set("X-Request-Id", c.get("requestId"));
  });
  app.use("*", securityHeaders);

  const api = new Hono<AppBindings>()
    .route("/articles", articleRoutes)
    .route("/videos", videoRoutes)
    .route("/references", referenceRoutes)
    .route("/glossary", glossaryRoutes)
    .route("/search", searchRoutes)
    .route("/events", analyticsRoutes)
    .route("/admin/articles", adminArticleRoutes)
    .route("/admin/videos", adminVideoRoutes)
    .route("/admin/updates", updateRoutes)
    .route("/admin/health", healthRoutes)
    .get("/health", (c) => c.json({ ok: true, env: c.env.APP_ENV }));

  app.route("/api", api);
  app.route("/media", mediaRoutes);
  app.route("/", seoRoutes);
  app.route("/", embedRoutes);
  app.get("/bai-viet/:slug", prerenderArticle);

  // Mọi đường dẫn khác: giao diện React (static assets, SPA fallback)
  app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

  app.onError((err, c) => {
    if (err instanceof AppError) {
      return c.json({ error: { code: err.code, message: err.message } }, httpStatus[err.code]);
    }
    if (err instanceof HTTPException) return err.getResponse();
    console.error(JSON.stringify({ level: "error", requestId: c.get("requestId"), path: c.req.path, message: String(err) }));
    return c.json({ error: { code: "INTERNAL", message: "Lỗi hệ thống, vui lòng thử lại" } }, 500);
  });

  return app;
}

export type ApiType = ReturnType<typeof createApp>;
