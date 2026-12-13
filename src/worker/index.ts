import { createApp } from "./app";
import type { Env } from "./core/env";
import { container, syncConfig } from "./container";
import { syncChannel } from "./modules/videos/application/syncChannel";
import { invalidatePrefix } from "./core/http/cache";
import { collectStudies } from "./modules/updates/application/collectStudies";

const app = createApp();

export default {
  fetch: app.fetch,
  // Cron: mỗi 6 giờ đồng bộ video; "0 23 * * SUN" (6:00 sáng thứ Hai giờ VN) tìm nghiên cứu mới vào hàng chờ duyệt.
  async scheduled(event, env, ctx) {
    if (event.cron === "0 23 * * SUN" || event.cron === "0 23 * * 1") {
      ctx.waitUntil(collectStudies(container(env)).then((r) => console.log(JSON.stringify({ level: "info", job: "pubmed", ...r }))));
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
