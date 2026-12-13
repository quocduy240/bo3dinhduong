import type { AdminArticleDto, ArticleDetail, ArticleSummary, Paginated, Topic } from "@shared/contracts";
import { AppError } from "../../../core/errors";
import { canShowProductBlock, readingMinutes, type Article } from "../domain/article";
import type { ArticleRepository } from "./ports";
import type { VideoQuery } from "../../videos/application/ports";
import { isArticleStale } from "../../health/domain/linkAudit";

export function toSummary(a: Article): ArticleSummary {
  return {
    slug: a.slug, title: a.title, excerpt: a.excerpt, topic: a.topic, isPillar: a.isPillar,
    readingMinutes: readingMinutes(a.contentHtml), coverUrl: a.coverUrl, updatedAt: a.updatedAt,
  };
}

export function toAdminArticleDto(a: Article): AdminArticleDto {
  return {
    ...toSummary(a),
    contentHtml: a.contentHtml,
    healthSensitive: a.healthSensitive,
    status: a.status,
    needsReview: Boolean(a.needsReview) || isArticleStale(a.updatedAt),
  };
}

export async function listArticles(repo: ArticleRepository, q: { topic?: Topic; limit?: number; cursor?: string }): Promise<Paginated<ArticleSummary>> {
  const limit = Math.min(Math.max(q.limit ?? 12, 1), 50);
  const page = await repo.list({ topic: q.topic, limit, cursor: q.cursor });
  return { items: page.items.map(toSummary), nextCursor: page.nextCursor };
}

/** Danh sách đầy đủ bài viết (cả nháp và đã đăng) cho trang quản trị. */
export async function listAllArticlesForAdmin(repo: ArticleRepository): Promise<AdminArticleDto[]> {
  const items = await repo.listAll();
  return items.map(toAdminArticleDto);
}

/** Một bài + bài liên quan + video cùng chủ đề: người đọc đi sâu tiếp mà không rời trang. */
export async function getArticle(repo: ArticleRepository, videos: VideoQuery, slug: string): Promise<ArticleDetail> {
  const a = await repo.findBySlug(slug);
  if (!a || a.status !== "published") throw new AppError("NOT_FOUND", "Không tìm thấy bài viết");
  const showProductBlock = canShowProductBlock(a);
  const [related, vids, updates] = await Promise.all([
    repo.related(a, 4),
    videos.byTopic(a.topic, 4, { nearProduct: showProductBlock }),
    repo.updatesFor(a.slug),
  ]);
  return { ...toSummary(a), contentHtml: a.contentHtml, showProductBlock, related: related.map(toSummary), videos: vids, updates };
}
