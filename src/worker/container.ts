import type { Env } from "./core/env";
import { D1ArticleRepository } from "./modules/articles/infrastructure/d1ArticleRepository";
import { D1VideoRepository } from "./modules/videos/infrastructure/d1VideoRepository";
import { YoutubeRssFeed } from "./modules/videos/infrastructure/youtubeRssFeed";
import type { SyncConfig } from "./modules/videos/application/syncChannel";
import { D1UpdateRepository } from "./modules/updates/infrastructure/d1UpdateRepository";
import { PubmedSource } from "./modules/updates/infrastructure/pubmedSource";
import { FallbackWriter, GeminiWriter, WorkersAiWriter } from "./modules/updates/infrastructure/aiWriters";
import type { AiWriter } from "./modules/updates/application/ports";
import { D1HealthRepository } from "./modules/health/infrastructure/d1HealthRepository";
import { FetchLinkProber } from "./modules/health/infrastructure/fetchLinkProber";
import { MermaidServiceAdapter } from "./modules/diagrams/infrastructure/mermaidServiceAdapter";

/**
 * Composition root: nơi DUY NHẤT nối interface với cài đặt cụ thể.
 * Muốn đổi D1 sang dịch vụ khác, hay thay RSS bằng YouTube Data API: chỉ sửa file này.
 */
export function container(env: Env) {
  const videos = new D1VideoRepository(env.DB);
  return {
    articles: new D1ArticleRepository(env.DB),
    videos,
    videoQuery: videos,
    feed: new YoutubeRssFeed(),
    updates: new D1UpdateRepository(env.DB),
    repo: new D1UpdateRepository(env.DB),
    source: new PubmedSource(env.NCBI_API_KEY),
    health: new D1HealthRepository(env.DB),
    prober: new FetchLinkProber(),
    diagrams: new MermaidServiceAdapter(env.MERMAID_SVC, {
      geminiApiKey: env.GEMINI_API_KEY,
      geminiModel: env.GEMINI_MODEL,
      ai: env.AI,
      workersAiModel: env.WORKERS_AI_MODEL,
    }),
    ai: new FallbackWriter([
      ...(env.GEMINI_API_KEY ? [new GeminiWriter(env.GEMINI_API_KEY, env.GEMINI_MODEL)] : []),
      ...(env.AI ? [new WorkersAiWriter(env.AI, env.WORKERS_AI_MODEL)] : []),
    ] as AiWriter[]),
  };
}

export function syncConfig(env: Env): SyncConfig {
  return {
    channelId: env.YT_CHANNEL_ID,
    autoPublish: env.YT_AUTO_PUBLISH === "true",
    keywords: { tao: env.YT_KEYWORDS_TAO, co: env.YT_KEYWORDS_CO, greens: env.YT_KEYWORDS_GREENS, block: env.YT_BLOCK_NEAR_PRODUCT },
  };
}
