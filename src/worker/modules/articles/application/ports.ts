import type { ArticleUpdateDto, Topic } from "@shared/contracts";
import type { Article } from "../domain/article";

/** Cổng (port): tầng ứng dụng chỉ phụ thuộc interface này, hạ tầng (D1, bộ nhớ) cài đặt nó. */
export interface ArticleRepository {
  list(opts: { topic?: Topic; limit: number; cursor?: string }): Promise<{ items: Article[]; nextCursor: string | null }>;
  listAll(): Promise<Article[]>;
  findBySlug(slug: string): Promise<Article | null>;
  related(article: Article, limit: number): Promise<Article[]>;
  /** Các đoạn "Cập nhật mới" đã được duyệt cho bài. */
  updatesFor(slug: string): Promise<ArticleUpdateDto[]>;
  upsert(input: Omit<Article, "id" | "updatedAt">): Promise<Article>;
}
