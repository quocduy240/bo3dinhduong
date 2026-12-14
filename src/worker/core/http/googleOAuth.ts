import type { Env } from "../env";
import { parseEmails } from "./access";

export const OAUTH_STATE_COOKIE = "bo3_oauth_nonce";
export const ADMIN_SESSION_COOKIE = "bo3_admin_session";

const STATE_TTL_SECONDS = 10 * 60; // 10 phút
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 ngày

const STATE_KEY_PREFIX = "oauth:state:";
const SESSION_KEY_PREFIX = "oauth:session:";

const GOOGLE_AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
}

export interface StoredOAuthState {
  nonceHash: string;
  codeVerifier: string;
  redirectUri: string;
  expiresAt: number;
}

export interface StoredAdminSession {
  email: string;
  name?: string;
  createdAt: number;
  expiresAt: number;
}

export interface GoogleIdentity {
  email: string;
  name?: string;
}

function readProcessEnv(key: string): string {
  try {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    return proc?.env?.[key]?.trim() ?? "";
  } catch {
    return "";
  }
}

export function getGoogleOAuthConfig(env: Partial<Env>): GoogleOAuthConfig | null {
  const clientId = env.GOOGLE_CLIENT_ID?.trim() || readProcessEnv("GOOGLE_CLIENT_ID");
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim() || readProcessEnv("GOOGLE_CLIENT_SECRET");
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function isGoogleOAuthConfigured(env: Partial<Env>): boolean {
  return getGoogleOAuthConfig(env) !== null;
}

/**
 * Xác định origin hợp lệ cho redirect_uri và kiểm tra Origin CSRF:
 * - Ưu tiên APP_URL (môi trường AI Studio preview sau reverse proxy).
 * - Trên Cloudflare Workers production dùng SITE_URL (https://bo3dinhduong.duyvo.win).
 * - Localhost dev (khi chưa đặt APP_URL) dùng origin của request.
 */
export function resolveAuthOrigin(env: Partial<Env>, reqUrl: string): string {
  const boundAppUrl = env.APP_URL?.trim();
  if (boundAppUrl) return boundAppUrl.replace(/\/+$/, "");
  const procAppUrl = readProcessEnv("APP_URL");
  try {
    const u = new URL(reqUrl);
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") {
      return (procAppUrl || u.origin).replace(/\/+$/, "");
    }
    if (env.SITE_URL?.trim()) return env.SITE_URL.trim().replace(/\/+$/, "");
    return u.origin;
  } catch {
    return (procAppUrl || env.SITE_URL?.trim() || "https://bo3dinhduong.duyvo.win").replace(/\/+$/, "");
  }
}

export function getGoogleRedirectUri(env: Partial<Env>, reqUrl: string): string {
  return `${resolveAuthOrigin(env, reqUrl)}/auth/callback`;
}

export function isAllowedMutationOrigin(
  originHeader: string | undefined,
  env: Partial<Env>,
  reqUrl: string,
): boolean {
  if (!originHeader) return false;
  try {
    const normalized = new URL(originHeader).origin;
    const expectedAuthOrigin = new URL(resolveAuthOrigin(env, reqUrl)).origin;
    if (normalized === expectedAuthOrigin) return true;
    const reqOrigin = new URL(reqUrl).origin;
    return normalized === reqOrigin;
  } catch {
    return false;
  }
}

export function getCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export function buildCookieHeader(
  name: string,
  value: string,
  opts: { path: string; maxAge: number; secure: boolean },
): string {
  const parts = [`${name}=${value}`, `Path=${opts.path}`, `Max-Age=${opts.maxAge}`, "HttpOnly"];
  if (opts.secure) {
    parts.push("Secure", "SameSite=None");
  } else {
    parts.push("SameSite=Lax");
  }
  return parts.join("; ");
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomHex(byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

export function randomBase64Url(byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return toBase64Url(buf);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return toHex(new Uint8Array(digest));
}

export async function pkceS256Challenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(ha);
  const y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0 && a.length === b.length;
}

export async function createGoogleAuthRequest(
  kv: KVNamespace,
  config: GoogleOAuthConfig,
  redirectUri: string,
): Promise<{ url: string; nonce: string; state: string }> {
  const state = randomHex(32);
  const nonce = randomHex(32);
  const codeVerifier = randomBase64Url(32);
  const [nonceHash, codeChallenge] = await Promise.all([
    sha256Hex(nonce),
    pkceS256Challenge(codeVerifier),
  ]);

  const record: StoredOAuthState = {
    nonceHash,
    codeVerifier,
    redirectUri,
    expiresAt: Date.now() + STATE_TTL_SECONDS * 1000,
  };
  await kv.put(`${STATE_KEY_PREFIX}${state}`, JSON.stringify(record), {
    expirationTtl: STATE_TTL_SECONDS,
  });

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return { url: `${GOOGLE_AUTHORIZE_URL}?${params.toString()}`, nonce, state };
}

export async function consumeGoogleOAuthState(
  kv: KVNamespace,
  state: string | undefined,
  cookieNonce: string | null,
  now = Date.now(),
): Promise<StoredOAuthState | null> {
  if (!state || !cookieNonce || !/^[0-9a-f]{32,128}$/i.test(state)) return null;
  const key = `${STATE_KEY_PREFIX}${state}`;
  const raw = await kv.get(key);
  await kv.delete(key); // Single-use state
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as StoredOAuthState;
    if (!parsed || typeof parsed.nonceHash !== "string" || typeof parsed.codeVerifier !== "string") {
      return null;
    }
    if (parsed.expiresAt <= now) return null;
    const actualHash = await sha256Hex(cookieNonce);
    if (!(await constantTimeEqual(parsed.nonceHash, actualHash))) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function exchangeGoogleCodeForIdentity(
  opts: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
    config: GoogleOAuthConfig;
    allowedEmails: string[];
    fetcher?: typeof fetch;
  },
): Promise<{ ok: true; identity: GoogleIdentity } | { ok: false; code: "TOKEN_EXCHANGE" | "UNVERIFIED_EMAIL" | "FORBIDDEN_EMAIL"; message: string }> {
  const fetcher = opts.fetcher ?? fetch;
  const tokenRes = await fetcher(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: opts.config.clientId,
      client_secret: opts.config.clientSecret,
      code: opts.code,
      code_verifier: opts.codeVerifier,
      redirect_uri: opts.redirectUri,
    }),
  });

  const tokenData = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
  };
  if (!tokenRes.ok || !tokenData.access_token) {
    return {
      ok: false,
      code: "TOKEN_EXCHANGE",
      message: "Không thể xác thực mã đăng nhập với Google. Vui lòng thử lại.",
    };
  }

  const userRes = await fetcher(GOOGLE_USERINFO_URL, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });
  const userInfo = (await userRes.json().catch(() => ({}))) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  if (!userRes.ok || !userInfo.email || userInfo.email_verified !== true) {
    return {
      ok: false,
      code: "UNVERIFIED_EMAIL",
      message: "Tài khoản Google chưa xác minh email.",
    };
  }

  const email = userInfo.email.trim().toLowerCase();
  if (!opts.allowedEmails.includes(email)) {
    return {
      ok: false,
      code: "FORBIDDEN_EMAIL",
      message: `Tài khoản ${email} không nằm trong danh sách Gmail quản trị được phép.`,
    };
  }

  return {
    ok: true,
    identity: {
      email,
      name: typeof userInfo.name === "string" ? userInfo.name.trim().slice(0, 100) : undefined,
    },
  };
}

export async function createAdminSession(
  kv: KVNamespace,
  identity: GoogleIdentity,
  now = Date.now(),
): Promise<string> {
  const sessionId = randomHex(32);
  const record: StoredAdminSession = {
    email: identity.email,
    name: identity.name,
    createdAt: now,
    expiresAt: now + SESSION_TTL_SECONDS * 1000,
  };
  await kv.put(`${SESSION_KEY_PREFIX}${sessionId}`, JSON.stringify(record), {
    expirationTtl: SESSION_TTL_SECONDS,
  });
  return sessionId;
}

export async function readAdminSession(
  kv: KVNamespace,
  sessionId: string | null,
  allowedEmailsRaw: string | undefined,
  now = Date.now(),
): Promise<StoredAdminSession | null> {
  if (!sessionId || !/^[0-9a-f]{32,128}$/i.test(sessionId)) return null;
  const key = `${SESSION_KEY_PREFIX}${sessionId}`;
  const raw = await kv.get(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredAdminSession;
    if (!parsed || typeof parsed.email !== "string" || typeof parsed.expiresAt !== "number") {
      return null;
    }
    if (parsed.expiresAt <= now) {
      await kv.delete(key);
      return null;
    }
    const email = parsed.email.trim().toLowerCase();
    const allowed = parseEmails(allowedEmailsRaw);
    if (!allowed.includes(email)) {
      await kv.delete(key);
      return null;
    }
    return { ...parsed, email };
  } catch {
    return null;
  }
}

export async function deleteAdminSession(kv: KVNamespace, sessionId: string | null): Promise<void> {
  if (!sessionId || !/^[0-9a-f]{32,128}$/i.test(sessionId)) return;
  await kv.delete(`${SESSION_KEY_PREFIX}${sessionId}`);
}

export const SESSION_MAX_AGE_SECONDS = SESSION_TTL_SECONDS;
export const STATE_MAX_AGE_SECONDS = STATE_TTL_SECONDS;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderOAuthCallbackHtml(
  opts: { success: true; cspNonce: string } | { success: false; error: string; cspNonce: string },
): string {
  const payload = opts.success
    ? { type: "OAUTH_AUTH_SUCCESS" }
    : { type: "OAUTH_AUTH_ERROR", error: opts.error };
  const safeJson = JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");

  const statusText = opts.success
    ? "Đăng nhập Google thành công. Cửa sổ này sẽ tự đóng…"
    : opts.error;

  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Xác thực Google quản trị</title>
    <style>
      body{font-family:system-ui,-apple-system,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#faf8f3;color:#1d2e24;padding:24px;text-align:center}
      .card{max-width:380px;background:#fff;border:1px solid rgba(0,0,0,.1);border-radius:20px;padding:24px;box-shadow:0 6px 24px rgba(0,0,0,.06)}
      p{margin:0;font-size:15px;line-height:1.5}
      a{display:inline-block;margin-top:14px;color:#1b4332;font-weight:700;font-size:14px}
    </style>
  </head>
  <body>
    <div class="card">
      <p>${escapeHtml(statusText)}</p>
      <a href="/admin">Quay lại trang quản trị</a>
    </div>
    <script nonce="${opts.cspNonce}">
      (function () {
        var msg = ${safeJson};
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(msg, window.location.origin);
            window.close();
            return;
          }
        } catch (e) {}
        if (msg.type === "OAUTH_AUTH_SUCCESS") {
          window.location.replace("/admin");
        } else {
          window.location.replace("/admin?auth_error=" + encodeURIComponent(msg.error || "Đăng nhập thất bại"));
        }
      })();
    </script>
  </body>
</html>`;
}
