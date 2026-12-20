import type { MiddlewareHandler } from "hono";
import type { AppBindings } from "../env";
import { AppError } from "../errors";
import { runBg } from "./cache";

/** Giới hạn tần suất theo IP, cửa sổ 60 giây, đếm trong KV (ghi nền qua waitUntil để không làm chậm API). */
export function rateLimit(limitPerMinute: number, bucket: string): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const ip = c.req.header("CF-Connecting-IP") ?? "unknown";
    const key = `rl:${bucket}:${ip}:${Math.floor(Date.now() / 60_000)}`;
    const count = Number((await c.env.CACHE.get(key)) ?? 0);
    if (count >= limitPerMinute) throw new AppError("RATE_LIMITED", "Quá nhiều yêu cầu, thử lại sau 1 phút");
    runBg(c, c.env.CACHE.put(key, String(count + 1), { expirationTtl: 120 }));
    await next();
  };
}
