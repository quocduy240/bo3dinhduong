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
import { adminInsightsRoutes, analyticsRoutes } from "./modules/analytics/routes";
import { seoRoutes } from "./modules/seo/http/routes";
import { embedRoutes } from "./modules/embed/http/routes";
import { prerenderArticle, prerenderStatic, STATIC_PAGES } from "./modules/seo/http/prerender";
import { updateRoutes } from "./modules/updates/http/routes";
import { healthRoutes } from "./modules/health/http/routes";
import { adminIdentity } from "./core/http/auth";
import { isGoogleOAuthConfigured } from "./core/http/googleOAuth";
import { authApiRoutes, authCallbackRoutes } from "./modules/auth/routes";
import { adminMediaRoutes } from "./modules/media/adminRoutes";
import { adminSettingsRoutes, settingsRoutes } from "./modules/settings/http/routes";
import { adminContactRoutes, contactRoutes } from "./modules/contact/http/routes";
import { adminDiagramRoutes, diagramRoutes, publicDiagramRoutes } from "./modules/diagrams/http/routes";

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
    .route("/auth", authApiRoutes)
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
    .route("/admin/media", adminMediaRoutes)
    .route("/settings", settingsRoutes)
    .route("/contact", contactRoutes)
    .route("/admin/settings", adminSettingsRoutes)
    .route("/admin/contact-requests", adminContactRoutes)
    .route("/diagrams", publicDiagramRoutes)
    .route("/admin/diagrams", adminDiagramRoutes)
    .route("/admin/insights", adminInsightsRoutes)
    // Kiểm tra phiên đăng nhập Gmail (Google OAuth 2.0 hoặc Cloudflare Access) để giao diện /admin vào thẳng
    .get("/admin/me", async (c) => {
      const id = await adminIdentity(c);
      const googleOAuthConfigured = isGoogleOAuthConfigured(c.env);
      return id
        ? c.json({ email: id.email, name: id.name, via: id.via, googleOAuthConfigured }, 200, { "Cache-Control": "no-store" })
        : c.json(
            {
              error: { code: "UNAUTHORIZED", message: "Chưa đăng nhập Gmail quản trị" },
              googleOAuthConfigured,
            },
            401,
            { "Cache-Control": "no-store" },
          );
    })
    .get("/health", async (c) => {
      // Kiểm tra thật D1 (có bảng + dữ liệu) và KV; lỗi thì trả 503 để giám sát phát hiện ngay
      const checks: Record<string, string> = {};
      try {
        const r = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM articles WHERE status='published'").first<{ n: number }>();
        checks.d1 = r && r.n > 0 ? "ok" : "empty";
      } catch { checks.d1 = "error"; }
      try { await c.env.CACHE.get("health:ping"); checks.kv = "ok"; } catch { checks.kv = "error"; }
      const ok = Object.values(checks).every((v) => v === "ok");
      return c.json(
        { ok, env: c.env.APP_ENV, checks, mermaidBinding: Boolean(c.env.MERMAID_SVC) },
        ok ? 200 : 503,
        { "Cache-Control": "no-store" },
      );
    });

  app.route("/api", api);
  app.route("/", authCallbackRoutes);
  app.route("/media", mediaRoutes);
  app.route("/diagrams", diagramRoutes);
  app.route("/", seoRoutes);
  app.route("/", embedRoutes);
  app.get("/bai-viet/:slug", prerenderArticle);
  for (const path of Object.keys(STATIC_PAGES)) app.get(path, prerenderStatic);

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
