import type { MiddlewareHandler } from "hono";
import type { AppBindings } from "../env";
import { AppError } from "../errors";
import { parseEmails, verifyAccessJwt } from "./access";
import {
  ADMIN_SESSION_COOKIE,
  getCookie,
  isAllowedMutationOrigin,
  readAdminSession,
} from "./googleOAuth";

export interface AdminIdentity {
  email: string;
  name?: string;
  via: "google" | "cloudflare-access";
}

/** So sánh thời gian hằng định, chống đoán token qua thời gian phản hồi. */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0 && a.length === b.length;
}

/**
 * Danh tính quản trị đã xác thực Gmail:
 * 1) Phiên đăng nhập trực tiếp qua Google OAuth 2.0 (cookie HttpOnly lưu trong KV).
 * 2) Dự phòng: Cloudflare Access JWT (nếu đã bật Zero Trust).
 */
export async function adminIdentity(
  c: Parameters<MiddlewareHandler<AppBindings>>[0],
): Promise<AdminIdentity | null> {
  const method = c.req.method.toUpperCase();
  const isMutation = method !== "GET" && method !== "HEAD";

  // 1) Phiên Google OAuth 2.0 trực tiếp (ưu tiên)
  const sid = getCookie(c.req.header("Cookie"), ADMIN_SESSION_COOKIE);
  if (sid) {
    if (isMutation) {
      if (
        !isAllowedMutationOrigin(c.req.header("Origin"), c.env, c.req.url) ||
        c.req.header("Sec-Fetch-Site") === "cross-site"
      ) {
        return null;
      }
    }
    const session = await readAdminSession(c.env.CACHE, sid, c.env.ADMIN_EMAILS);
    if (session) {
      return { email: session.email, name: session.name, via: "google" };
    }
  }

  // 2) Dự phòng: Cloudflare Access JWT
  const { ACCESS_TEAM_DOMAIN: teamDomain, ACCESS_AUD: aud } = c.env;
  if (!teamDomain || !aud) return null;
  if (isMutation) {
    const origin = c.req.header("Origin");
    const reqOrigin = new URL(c.req.url).origin;
    if (origin && origin !== reqOrigin) return null;
    if (c.req.header("Sec-Fetch-Site") === "cross-site") return null;
  }
  const jwt = c.req.header("Cf-Access-Jwt-Assertion")
    ?? getCookie(c.req.header("Cookie"), "CF_Authorization");
  if (!jwt) return null;
  try {
    const email = await verifyAccessJwt(jwt, {
      teamDomain,
      aud,
      allowedEmails: parseEmails(c.env.ADMIN_EMAILS),
    });
    return email ? { email, via: "cloudflare-access" } : null;
  } catch {
    return null;
  }
}

/** Email quản trị đã đăng nhập Gmail (Google OAuth hoặc Cloudflare Access), hoặc null. */
export async function accessEmail(c: Parameters<MiddlewareHandler<AppBindings>>[0]): Promise<string | null> {
  return (await adminIdentity(c))?.email ?? null;
}

/** Cho phép vào khu quản trị khi: đã đăng nhập Gmail hợp lệ (Google OAuth / Cloudflare Access) HOẶC có ADMIN_TOKEN đúng (dự phòng). */
export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  if (await adminIdentity(c)) return next();
  const token = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token || !c.env.ADMIN_TOKEN || c.env.ADMIN_TOKEN.length < 32 || !(await safeEqual(token, c.env.ADMIN_TOKEN))) {
    throw new AppError("UNAUTHORIZED", "Chưa đăng nhập Gmail quản trị hoặc sai mã quản trị");
  }
  await next();
};
