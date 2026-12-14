// src/worker/modules/contact/http/routes.ts
import { Hono, type MiddlewareHandler } from "hono";
import { z } from "zod";
import { CONTACT_TOPICS, type ContactTopic } from "@shared/duyvo";
import type { AppBindings } from "../../../core/env";
import { AppError } from "../../../core/errors";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { D1SettingsRepository } from "../../settings/infrastructure/d1SettingsRepository";
import { ContactDisabledError, ContactVerificationError } from "../domain/verification";
import { issueChallenge, revealContact, type ContactDeps } from "../application/useCases";
import { D1ContactLog, KvChallengeStore } from "../infrastructure/adapters";

const deps = (env: AppBindings["Bindings"]): ContactDeps => ({
  settings: new D1SettingsRepository(env.DB),
  challenges: new KvChallengeStore(env.CACHE),
  log: new D1ContactLog(env.DB),
  newId: () => crypto.randomUUID(),
  rand: () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32,
  now: () => Date.now(),
});

/** Đổi lỗi miền sang lỗi HTTP: không để lộ chi tiết hệ thống. */
async function run<T>(fn: () => Promise<T>): Promise<T> {
  try { return await fn(); } catch (e) {
    if (e instanceof ContactVerificationError) throw new AppError("VALIDATION", e.message);
    if (e instanceof ContactDisabledError) throw new AppError("NOT_FOUND", e.message);
    throw e;
  }
}

/** Giới hạn theo giờ: tối đa `limit` lần xem liên hệ mỗi IP mỗi giờ. */
const hourly = (limit: number): MiddlewareHandler<AppBindings> => async (c, next) => {
  const key = `rl:contact-h:${c.req.header("CF-Connecting-IP") ?? "unknown"}:${Math.floor(Date.now() / 3_600_000)}`;
  const n = Number((await c.env.CACHE.get(key)) ?? 0);
  if (n >= limit) throw new AppError("RATE_LIMITED", "Bạn đã gửi nhiều yêu cầu, vui lòng thử lại sau 1 giờ");
  await c.env.CACHE.put(key, String(n + 1), { expirationTtl: 3_700 });
  await next();
};

const reveal = z.object({
  challengeId: z.string().max(64),
  answer: z.string().max(10),
  name: z.string().max(80),
  topic: z.enum(Object.keys(CONTACT_TOPICS) as [ContactTopic, ...ContactTopic[]]),
  message: z.string().max(1200),
  consent: z.boolean(),
  website: z.string().max(200).default(""),
});

const noStore = { "Cache-Control": "no-store" };

export const contactRoutes = new Hono<AppBindings>()
  .get("/challenge", rateLimit(10, "contact-ch"), async (c) => c.json(await run(() => issueChallenge(deps(c.env))), 200, noStore))
  .post("/reveal", rateLimit(5, "contact"), hourly(6), async (c) => {
    const p = reveal.safeParse(await c.req.json().catch(() => null));
    if (!p.success) throw new AppError("VALIDATION", "Vui lòng điền đủ thông tin");
    return c.json(await run(() => revealContact(deps(c.env), p.data)), 200, noStore);
  });

export const adminContactRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => c.json(await new D1ContactLog(c.env.DB).list(100), 200, noStore))
  .delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) throw new AppError("VALIDATION", "Mã yêu cầu không hợp lệ");
    await new D1ContactLog(c.env.DB).remove(id);
    return c.json({ ok: true }, 200, noStore);
  });
