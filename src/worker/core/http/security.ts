import type { MiddlewareHandler } from "hono";
import type { AppBindings } from "../env";

/** Header bảo mật cho mọi phản hồi. Trang /embed/* được phép nhúng vào cửa hàng, còn lại cấm nhúng. */
export const securityHeaders: MiddlewareHandler<AppBindings> = async (c, next) => {
  await next();
  const isEmbed = c.req.path.startsWith("/embed");
  const frameAncestors = isEmbed ? `'self' ${c.env.EMBED_ALLOWED_ORIGINS.split(",").join(" ")}` : "'none'";
  // Phản hồi từ ASSETS/fetch có header bất biến: tạo bản sao để ghi được header
  c.res = new Response(c.res.body, c.res);
  const h = c.res.headers;
  const p = c.req.path;
  const isAuthCallback = p === "/auth/callback" || p === "/auth/callback/";
  const isAdminUi = p === "/admin" || p.startsWith("/admin/");
  if (!((p.startsWith("/diagrams/") || isAuthCallback) && h.has("Content-Security-Policy"))) {
    h.set(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        "img-src 'self' data: https://i.ytimg.com",
        "frame-src https://www.youtube-nocookie.com",
        "connect-src 'self'",
        `frame-ancestors ${frameAncestors}`,
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests",
      ].join("; "),
    );
  }
  h.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  h.set("Cross-Origin-Opener-Policy", isAdminUi || isAuthCallback ? "same-origin-allow-popups" : "same-origin");
  if (!isEmbed) h.set("X-Frame-Options", "DENY");
  if (isAdminUi || isAuthCallback || p.startsWith("/api/admin") || p.startsWith("/api/auth")) {
    h.set("X-Robots-Tag", "noindex, nofollow");
  }
};
