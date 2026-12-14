/** Hợp đồng dữ liệu dùng chung giữa API (Worker) và giao diện (React). Đổi ở đây = đổi cả hai phía. */
export type Topic = "tao" | "co" | "greens" | "bo3" | "khoa-hoc" | "chat-luong" | "loi-song";

export const TOPICS: Record<Topic, string> = {
  tao: "Tảo Spirulina & Chlorella",
  co: "Cỏ lúa mì non",
  greens: "Organic Greens",
  bo3: "Kết hợp bộ 3",
  "khoa-hoc": "Khoa học và bằng chứng",
  "chat-luong": "Chất lượng và hàng thật",
  "loi-song": "Lối sống và thực dưỡng",
};

export type EvidenceLevel = "kha-vung" | "trung-binh" | "han-che" | "rat-han-che" | "quan-diem";

export type ArticleStatus = "draft" | "published";
export type VideoStatus = "published" | "pending" | "hidden";

export interface ArticleSummary {
  slug: string;
  title: string;
  excerpt: string;
  topic: Topic;
  isPillar: boolean;
  readingMinutes: number;
  coverUrl: string | null;
  updatedAt: string;
}

export interface AdminArticleDto extends ArticleSummary {
  contentHtml: string;
  healthSensitive: boolean;
  status: ArticleStatus;
  needsReview: boolean;
}

export interface ArticleDetail extends ArticleSummary {
  contentHtml: string;
  /** Có khối sản phẩm (nút tư vấn) hay không. Bài về bệnh/sức khoẻ cụ thể = false theo quy định. */
  showProductBlock: boolean;
  related: ArticleSummary[];
  videos: VideoDto[];
  updates: ArticleUpdateDto[];
}

export interface ArticleUpdateDto {
  paragraphVi: string;
  sourceUrl: string;
  level: EvidenceLevel;
  createdAt: string;
}

export interface VideoDto {
  youtubeId: string;
  title: string;
  description?: string;
  topic: Topic;
  startSeconds: number;
  publishedAt: string | null;
}

export interface AdminVideoDto extends VideoDto {
  description: string;
  isBo3: boolean;
  nearProductAllowed: boolean;
  status: VideoStatus;
  pinned: boolean;
}

export interface AdminVideoPatch {
  topic?: Topic;
  pinned?: boolean;
  status?: VideoStatus;
  startSeconds?: number;
  isBo3?: boolean;
  nearProductAllowed?: boolean;
}

export interface ReferenceDto {
  id: number;
  topic: Topic;
  kind: string;
  level: EvidenceLevel;
  year: number;
  authors: string;
  title: string;
  venue: string;
  summaryVi: string;
  url: string | null;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

export interface LinkCheckDto {
  id: number;
  sourceType: "ref" | "article";
  sourceId: string;
  sourceTitle: string;
  url: string;
  statusCode: number | null;
  ok: boolean;
  error: string;
  checkedAt: string;
}

export interface StaleArticleDto {
  slug: string;
  title: string;
  topic: Topic;
  status: ArticleStatus;
  updatedAt: string;
  monthsOld: number;
}

export interface AdminHealthSummaryDto {
  brokenLinks: LinkCheckDto[];
  totalLinksChecked: number;
  lastCheckedAt: string | null;
  staleArticles: StaleArticleDto[];
}

export interface LinkCheckDto {
  id: number;
  sourceType: "ref" | "article";
  sourceId: string;
  sourceTitle: string;
  url: string;
  statusCode: number | null;
  ok: boolean;
  error: string;
  checkedAt: string;
}

export interface StaleArticleDto {
  slug: string;
  title: string;
  topic: Topic;
  status: ArticleStatus;
  updatedAt: string;
  monthsOld: number;
}

export interface AdminHealthSummaryDto {
  brokenLinks: LinkCheckDto[];
  totalLinksChecked: number;
  lastCheckedAt: string | null;
  staleArticles: StaleArticleDto[];
}

export interface ApiError {
  error: { code: string; message: string };
}
