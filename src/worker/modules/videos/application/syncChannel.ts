import { splitList } from "@shared/text";
import { tagVideo } from "../domain/topicTagger";
import type { ChannelFeed, VideoRepository } from "./ports";

export interface SyncConfig {
  channelId: string; autoPublish: boolean;
  keywords: { tao: string; co: string; greens: string; block: string };
}

/** Đồng bộ video mới từ kênh: chạy theo lịch (cron) hoặc khi quản trị bấm đồng bộ. */
export async function syncChannel(feed: ChannelFeed, repo: VideoRepository, cfg: SyncConfig) {
  if (!/^UC[\w-]{22}$/.test(cfg.channelId)) return { inserted: 0, updated: 0, skipped: "Chưa cấu hình YT_CHANNEL_ID" };
  const tagger = {
    tao: splitList(cfg.keywords.tao), co: splitList(cfg.keywords.co),
    greens: splitList(cfg.keywords.greens), blockNearProduct: splitList(cfg.keywords.block),
  };
  let inserted = 0, updated = 0;
  for (const e of await feed.fetchLatest(cfg.channelId)) {
    const t = tagVideo(e.title, e.description, tagger);
    const r = await repo.upsertFromFeed({
      ...e, ...t, status: cfg.autoPublish ? "published" : "pending", pinned: false,
    });
    r === "inserted" ? inserted++ : updated++;
  }
  return { inserted, updated };
}
