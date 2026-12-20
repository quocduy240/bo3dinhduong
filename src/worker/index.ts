import { createApp } from "./app";
import type { Env } from "./core/env";
import { container, syncConfig } from "./container";
import { syncChannel } from "./modules/videos/application/syncChannel";
import { invalidatePrefix } from "./core/http/cache";
import { collectStudies } from "./modules/updates/application/collectStudies";
import { runMonthlyHealthCheck } from "./modules/health/application/runMonthlyCheck";

const app = createApp();

export default {
  fetch: app.fetch,
  // Cron: 6 giờ/lần đồng bộ video & làm ấm KV; "0 23 * * SUN" (6h sáng thứ Hai VN) tìm nghiên cứu; "0 2 1 * *" (9h sáng ngày 1 hằng tháng VN) kiểm tra link hỏng & bài cũ.
  async scheduled(event, env, ctx) {
    if (event.cron === "0 23 * * SUN" || event.cron === "0 23 * * 1") {
      ctx.waitUntil(
        collectStudies(container(env))
          .then((r) => console.log(JSON.stringify({ level: "info", job: "pubmed", ...r })))
          .catch((err) => console.error(JSON.stringify({ level: "error", job: "pubmed", message: String(err) }))),
      );
      return;
    }
    if (event.cron === "0 2 1 * *") {
      const { health, prober } = container(env);
      ctx.waitUntil(
        runMonthlyHealthCheck(health, prober)
          .then((r) => console.log(JSON.stringify({ level: "info", job: "link-health", ...r })))
          .catch((err) => console.error(JSON.stringify({ level: "error", job: "link-health", message: String(err) }))),
      );
      return;
    }
    ctx.waitUntil(
      (async () => {
        try {
          const { feed, videos } = container(env);
          const r = await syncChannel(feed, videos, syncConfig(env));
          if ("inserted" in r && r.inserted > 0) {
            await Promise.all([
              invalidatePrefix(env.CACHE, "videos:"),
              invalidatePrefix(env.CACHE, "articles:one:"),
              env.CACHE.delete("seo:videos"),
              env.CACHE.delete("search:corpus:v1"),
            ]);
            // Làm ấm trước danh sách video mới nhất ở KV để lượt truy cập tiếp theo trúng cache ngay
            const fresh = await videos.latest(8);
            await env.CACHE.put("videos:latest:8", JSON.stringify(fresh), { expirationTtl: 1800 });
          }
          console.log(JSON.stringify({ level: "info", job: "yt-sync", ...r }));
        } catch (err) {
          console.error(JSON.stringify({ level: "error", job: "yt-sync", message: String(err) }));
        }
      })(),
    );
  },
} satisfies ExportedHandler<Env>;
