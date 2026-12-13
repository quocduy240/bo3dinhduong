import type { Topic } from "@shared/contracts";

/** Thực thể Bài viết: chỉ chứa quy tắc nghiệp vụ, không biết D1 hay HTTP. */
export interface Article {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  topic: Topic;
  isPillar: boolean;
  contentHtml: string;
  coverUrl: string | null;
  /** Bài thuộc nhóm "vấn đề sức khoẻ" không được đặt khối sản phẩm (tuân thủ quảng cáo VN). */
  healthSensitive: boolean;
  status: "draft" | "published";
  needsReview?: boolean;
  updatedAt: string;
}

const WORDS_PER_MINUTE = 220;

export function readingMinutes(html: string): number {
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export function canShowProductBlock(a: Pick<Article, "healthSensitive" | "topic">): boolean {
  return !a.healthSensitive;
}
