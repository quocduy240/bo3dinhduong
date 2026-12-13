/** Toàn bộ binding và biến môi trường. Thêm tính năng mới cần cấu hình: khai báo ở đây và trong wrangler.jsonc. */
export interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  ANALYTICS?: AnalyticsEngineDataset;
  APP_ENV: "production" | "staging" | "development";
  SITE_URL: string;
  STORE_URL: string;
  EMBED_ALLOWED_ORIGINS: string;
  ADMIN_TOKEN: string;
  YT_CHANNEL_ID: string;
  YT_AUTO_PUBLISH: string;
  YT_KEYWORDS_TAO: string;
  YT_KEYWORDS_CO: string;
  YT_KEYWORDS_GREENS: string;
  YT_BLOCK_NEAR_PRODUCT: string;
  YT_API_KEY?: string;
  AI?: Ai;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL: string;
  WORKERS_AI_MODEL: string;
  NCBI_API_KEY?: string;
}

export type AppBindings = { Bindings: Env; Variables: { requestId: string } };
