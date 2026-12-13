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
  topic: Topic;
  startSeconds: number;
  publishedAt: string | null;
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

export interface ApiError {
  error: { code: string; message: string };
}
