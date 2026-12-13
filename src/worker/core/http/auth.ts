import type { MiddlewareHandler } from "hono";
import type { AppBindings } from "../env";
import { AppError } from "../errors";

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

export const requireAdmin: MiddlewareHandler<AppBindings> = async (c, next) => {
  const token = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!c.env.ADMIN_TOKEN || c.env.ADMIN_TOKEN.length < 32 || !(await safeEqual(token, c.env.ADMIN_TOKEN))) {
    throw new AppError("UNAUTHORIZED", "Thiếu hoặc sai mã quản trị");
  }
  await next();
};
