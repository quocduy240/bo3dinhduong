import type { MermaidServiceRpc } from "@shared/mermaidRpc";

/** Toàn bộ binding và biến môi trường. Thêm tính năng mới cần cấu hình: khai báo ở đây và trong wrangler.jsonc. */
export interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  MEDIA: R2Bucket;
  ASSETS: Fetcher;
  ANALYTICS?: AnalyticsEngineDataset;
  /** Service Binding RPC nội bộ sang Worker mermaidliveeditor (entrypoint MermaidService). */
  MERMAID_SVC?: MermaidServiceRpc;
  APP_ENV: "production" | "staging" | "development";
  SITE_URL: string;
  STORE_URL: string;
  EMBED_ALLOWED_ORIGINS: string;
  ADMIN_TOKEN: string;
  /** Danh sách Gmail được vào /admin, cách nhau dấu phẩy. */
  ADMIN_EMAILS: string;
  /** Google OAuth 2.0 (Sign in with Google trực tiếp): đặt là Secret trên Cloudflare Dashboard / AI Studio. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** Tuỳ chọn: URL gốc môi trường preview (tự cấp trong AI Studio); production dùng SITE_URL. */
  APP_URL?: string;
  /** Cloudflare Access (tuỳ chọn dự phòng): tên miền đội, vd "ten-doi.cloudflareaccess.com". */
  ACCESS_TEAM_DOMAIN?: string;
  /** Cloudflare Access (tuỳ chọn dự phòng): Application Audience (AUD) tag. */
  ACCESS_AUD?: string;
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
