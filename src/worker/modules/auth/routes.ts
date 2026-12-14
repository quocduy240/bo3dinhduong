import { Hono } from "hono";
import type { Context } from "hono";
import type { AppBindings } from "../../core/env";
import { parseEmails } from "../../core/http/access";
import { adminIdentity } from "../../core/http/auth";
import {
  ADMIN_SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  STATE_MAX_AGE_SECONDS,
  buildCookieHeader,
  consumeGoogleOAuthState,
  createAdminSession,
  createGoogleAuthRequest,
  deleteAdminSession,
  exchangeGoogleCodeForIdentity,
  getCookie,
  getGoogleOAuthConfig,
  getGoogleRedirectUri,
  isAllowedMutationOrigin,
  isGoogleOAuthConfigured,
  randomBase64Url,
  renderOAuthCallbackHtml,
  resolveAuthOrigin,
} from "../../core/http/googleOAuth";
import { rateLimit } from "../../core/http/rateLimit";

async function handleGoogleAuthUrl(c: Context<AppBindings>) {
  const config = getGoogleOAuthConfig(c.env);
  if (!config) {
    return c.json(
      {
        error: {
          code: "CONFIG_MISSING",
          message: "Chưa cấu hình GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET trên máy chủ.",
        },
      },
      500,
      { "Cache-Control": "no-store" },
    );
  }
  const authOrigin = resolveAuthOrigin(c.env, c.req.url);
  const redirectUri = getGoogleRedirectUri(c.env, c.req.url);
  const { url, nonce } = await createGoogleAuthRequest(c.env.CACHE, config, redirectUri);
  const secure = authOrigin.startsWith("https://");

  c.header("Cache-Control", "no-store");
  c.header(
    "Set-Cookie",
    buildCookieHeader(OAUTH_STATE_COOKIE, nonce, {
      path: "/auth/callback",
      maxAge: STATE_MAX_AGE_SECONDS,
      secure,
    }),
  );
  return c.json({ url, redirectUri }, 200);
}

/** Các endpoint API đăng nhập/đăng xuất Google OAuth 2.0 cho khu quản trị. */
export const authApiRoutes = new Hono<AppBindings>()
  .get("/google/url", rateLimit(20, "auth-url"), handleGoogleAuthUrl)
  .get("/url", rateLimit(20, "auth-url"), handleGoogleAuthUrl)
  .get("/status", async (c) => {
    const id = await adminIdentity(c);
    return c.json(
      {
        connected: Boolean(id),
        email: id?.email ?? null,
        via: id?.via ?? null,
        googleOAuthConfigured: isGoogleOAuthConfigured(c.env),
      },
      200,
      { "Cache-Control": "no-store" },
    );
  })
  .post("/logout", async (c) => {
    if (
      !isAllowedMutationOrigin(c.req.header("Origin"), c.env, c.req.url) ||
      c.req.header("Sec-Fetch-Site") === "cross-site"
    ) {
      return c.json({ error: { code: "FORBIDDEN", message: "Nguồn yêu cầu không hợp lệ." } }, 403, {
        "Cache-Control": "no-store",
      });
    }
    const sid = getCookie(c.req.header("Cookie"), ADMIN_SESSION_COOKIE);
    await deleteAdminSession(c.env.CACHE, sid);
    const secure = resolveAuthOrigin(c.env, c.req.url).startsWith("https://");
    c.header("Cache-Control", "no-store");
    c.header(
      "Set-Cookie",
      buildCookieHeader(ADMIN_SESSION_COOKIE, "", { path: "/", maxAge: 0, secure }),
    );
    return c.json({ ok: true }, 200);
  });

async function handleGoogleCallback(c: Context<AppBindings>) {
  const authOrigin = resolveAuthOrigin(c.env, c.req.url);
  const secure = authOrigin.startsWith("https://");
  const cspNonce = randomBase64Url(16);

  const sendHtml = (status: 200 | 400 | 403 | 500, html: string, extraCookies: string[] = []) => {
    const headers = new Headers({
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": [
        "default-src 'none'",
        `script-src 'nonce-${cspNonce}'`,
        "style-src 'unsafe-inline'",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
      ].join("; "),
    });
    // Luôn xoá cookie state dùng một lần
    headers.append(
      "Set-Cookie",
      buildCookieHeader(OAUTH_STATE_COOKIE, "", { path: "/auth/callback", maxAge: 0, secure }),
    );
    for (const cookie of extraCookies) headers.append("Set-Cookie", cookie);
    return new Response(html, { status, headers });
  };

  const oauthError = c.req.query("error");
  const code = c.req.query("code");
  const state = c.req.query("state");
  const stateNonce = getCookie(c.req.header("Cookie"), OAUTH_STATE_COOKIE);

  if (oauthError) {
    const message =
      oauthError === "access_denied"
        ? "Bạn đã huỷ đăng nhập Google."
        : "Đăng nhập Google không thành công.";
    return sendHtml(400, renderOAuthCallbackHtml({ success: false, error: message, cspNonce }));
  }

  if (!code || !state) {
    return sendHtml(
      400,
      renderOAuthCallbackHtml({
        success: false,
        error: "Thiếu thông tin xác thực từ Google.",
        cspNonce,
      }),
    );
  }

  const config = getGoogleOAuthConfig(c.env);
  if (!config) {
    return sendHtml(
      500,
      renderOAuthCallbackHtml({
        success: false,
        error: "Chưa cấu hình GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET.",
        cspNonce,
      }),
    );
  }

  const storedState = await consumeGoogleOAuthState(c.env.CACHE, state, stateNonce);
  if (!storedState) {
    return sendHtml(
      400,
      renderOAuthCallbackHtml({
        success: false,
        error: "Phiên xác thực đã hết hạn hoặc không khớp trình duyệt. Vui lòng thử lại.",
        cspNonce,
      }),
    );
  }

  try {
    const result = await exchangeGoogleCodeForIdentity({
      code,
      codeVerifier: storedState.codeVerifier,
      redirectUri: storedState.redirectUri,
      config,
      allowedEmails: parseEmails(c.env.ADMIN_EMAILS),
    });

    if (!result.ok) {
      const status = result.code === "FORBIDDEN_EMAIL" ? 403 : 400;
      return sendHtml(
        status,
        renderOAuthCallbackHtml({ success: false, error: result.message, cspNonce }),
      );
    }

    const sessionId = await createAdminSession(c.env.CACHE, result.identity);
    const sessionCookie = buildCookieHeader(ADMIN_SESSION_COOKIE, sessionId, {
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
      secure,
    });
    return sendHtml(200, renderOAuthCallbackHtml({ success: true, cspNonce }), [sessionCookie]);
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return sendHtml(
      500,
      renderOAuthCallbackHtml({
        success: false,
        error: "Không thể kết nối máy chủ Google để hoàn tất đăng nhập.",
        cspNonce,
      }),
    );
  }
}

/** Đăng ký cả /auth/callback và /auth/callback/ để tránh lỗi dấu gạch chéo cuối. */
export const authCallbackRoutes = new Hono<AppBindings>()
  .get("/auth/callback", rateLimit(20, "auth-cb"), handleGoogleCallback)
  .get("/auth/callback/", rateLimit(20, "auth-cb"), handleGoogleCallback);
