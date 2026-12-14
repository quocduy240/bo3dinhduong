import type { MiddlewareHandler } from "hono";
import type { AppBindings } from "../env";
import { AppError } from "../errors";
import { parseEmails, verifyAccessJwt } from "./access";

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

/** Email quản trị đã đăng nhập Gmail qua Cloudflare Access, hoặc null. */
export async function accessEmail(c: Parameters<MiddlewareHandler<AppBindings>>[0]): Promise<string | null> {
  const { ACCESS_TEAM_DOMAIN: teamDomain, ACCESS_AUD: aud } = c.env;
  if (!teamDomain || !aud) return null;
  const method = c.req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    const origin = c.req.header("Origin");
    const reqOrigin = new URL(c.req.url).origin;
    if (origin && origin !== reqOrigin) return null;
    if (c.req.header("Sec-Fetch-Site") === "cross-site") return null;
  }
  const jwt = c.req.header("Cf-Access-Jwt-Assertion")
    ?? /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(c.req.header("Cookie") ?? "")?.[1];
  if (!jwt) return null;
  try {
    return await verifyAccessJwt(jwt, { teamDomain, aud, allowedEmails: parseEmails(c.env.ADMIN_EMAILS) });
  } catch {
    return null;
  }
}

/** Cho phép vào khu quản trị khi: đã đăng nhập Gmail hợp lệ (Cloudflare Access) HOẶC có ADMIN_TOKEN đúng (dự phòng). */
export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  if (await accessEmail(c)) return next();
  const token = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token || !c.env.ADMIN_TOKEN || c.env.ADMIN_TOKEN.length < 32 || !(await safeEqual(token, c.env.ADMIN_TOKEN))) {
    throw new AppError("UNAUTHORIZED", "Chưa đăng nhập Gmail quản trị hoặc sai mã quản trị");
  }
  await next();
};
