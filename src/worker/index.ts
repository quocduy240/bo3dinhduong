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
  // Cron: 6 giờ/lần đồng bộ video; "0 23 * * SUN" (6h sáng thứ Hai VN) tìm nghiên cứu; "0 2 1 * *" (9h sáng ngày 1 hằng tháng VN) kiểm tra link hỏng & bài cũ.
  async scheduled(event, env, ctx) {
    if (event.cron === "0 23 * * SUN" || event.cron === "0 23 * * 1") {
      ctx.waitUntil(collectStudies(container(env)).then((r) => console.log(JSON.stringify({ level: "info", job: "pubmed", ...r }))));
      return;
    }
    if (event.cron === "0 2 1 * *") {
      const { health, prober } = container(env);
      ctx.waitUntil(runMonthlyHealthCheck(health, prober).then((r) => console.log(JSON.stringify({ level: "info", job: "link-health", ...r }))));
      return;
    }
    ctx.waitUntil((async () => {
      const { feed, videos } = container(env);
      const r = await syncChannel(feed, videos, syncConfig(env));
      if ("inserted" in r && r.inserted > 0) {
        await invalidatePrefix(env.CACHE, "videos:");
        await invalidatePrefix(env.CACHE, "articles:one:");
      }
      console.log(JSON.stringify({ level: "info", job: "yt-sync", ...r }));
    })());
  },
} satisfies ExportedHandler<Env>;
