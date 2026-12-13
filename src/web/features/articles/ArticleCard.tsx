import { Link } from "react-router";
import { TOPICS, type ArticleSummary } from "@shared/contracts";

export function ArticleCard({ a }: { a: ArticleSummary }) {
  return (
    <Link to={`/bai-viet/${a.slug}`} className="group flex flex-col gap-1 rounded-2xl border border-black/10 bg-white p-4 transition hover:-translate-y-0.5 hover:border-leaf">
      <span className="text-xs font-bold uppercase tracking-wide text-leaf">{TOPICS[a.topic]}{a.isPillar ? " · Bài trụ cột" : ""}</span>
      <b className="text-[17px] leading-snug text-deep group-hover:text-leaf">{a.title}</b>
      <span className="line-clamp-2 text-sm text-soft">{a.excerpt}</span>
      <span className="mt-auto pt-2 text-xs text-soft">{a.readingMinutes} phút đọc</span>
    </Link>
  );
}
