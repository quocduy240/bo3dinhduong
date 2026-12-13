import { useMemo, useRef } from "react";
import { Link, useParams } from "react-router";
import type { ArticleDetail, GlossaryTerm } from "@shared/contracts";
import { TOPICS } from "@shared/contracts";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";
import { useArticleEnhancer } from "../../shared/hooks/useArticleEnhancer";
import { useReadingProgress } from "../../shared/hooks/useReadingProgress";
import { ProductConsultBlock } from "../../shared/ui/ProductConsultBlock";
import { LiteYouTube } from "../../shared/ui/LiteYouTube";
import { ArticleCard } from "./ArticleCard";

export function ArticlePage({ embed = false }: { embed?: boolean }) {
  const { slug = "" } = useParams();
  const { data: a, error } = useApi<ArticleDetail>(`/articles/${slug}`);
  const { data: glossary } = useApi<GlossaryTerm[]>("/glossary");
  const body = useRef<HTMLDivElement>(null);
  const progress = useReadingProgress(slug);
  useSeo(a?.title ?? "", a?.excerpt);
  useArticleEnhancer(body, a?.contentHtml, glossary);
  const toc = useMemo(() => [...(a?.contentHtml.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g) ?? [])].map((m) => ({ id: m[1]!, text: m[2]!.replace(/<[^>]+>/g, "") })), [a]);

  if (error) return <p className="mx-auto max-w-3xl p-6">Không tìm thấy bài viết. <Link className="text-leaf underline" to="/kien-thuc">Xem bản đồ kiến thức</Link></p>;
  if (!a) return <div className="mx-auto max-w-3xl animate-pulse space-y-4 p-6"><div className="h-8 w-3/4 rounded bg-black/10" /><div className="h-4 rounded bg-black/10" /><div className="h-4 w-5/6 rounded bg-black/10" /></div>;

  return (
    <>
      {!embed && <div className="fixed inset-x-0 top-14 z-20 h-1 bg-transparent"><div className="h-full bg-sun transition-[width]" style={{ width: `${progress}%` }} /></div>}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-leaf">{TOPICS[a.topic]}{a.isPillar ? " · Bài trụ cột" : ""}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight text-deep sm:text-4xl">{a.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-soft">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-deep font-extrabold text-white">DV</span>
            <span>Biên soạn và cá nhân hoá bởi <b className="text-ink">Duy Vo</b></span>
            <span>Cập nhật {new Date(a.updatedAt).toLocaleDateString("vi-VN")}</span><span>{a.readingMinutes} phút đọc</span>
          </div>
          {/* Nội dung do quản trị soạn (đã xác thực token), hiển thị dưới CSP nghiêm ngặt */}
          <div ref={body} className="prose-bo3 mt-6" dangerouslySetInnerHTML={{ __html: a.contentHtml }} />
          {a.updates.length > 0 && (
            <section className="my-8 rounded-2xl border-l-4 border-sun bg-white p-5 shadow-sm">
              <h2 className="text-lg font-extrabold text-deep">Cập nhật mới từ nghiên cứu</h2>
              {a.updates.map((u) => (
                <p key={u.sourceUrl} className="mt-3 text-[16px]">{u.paragraphVi}{" "}
                  <a href={u.sourceUrl} target="_blank" rel="noopener" className="font-semibold text-leaf underline">Nguồn</a>
                  <span className="ml-2 text-xs text-soft">{new Date(u.createdAt).toLocaleDateString("vi-VN")}</span></p>
              ))}
            </section>
          )}
          {a.showProductBlock && <ProductConsultBlock medium={`bai-viet-${a.slug}`} />}
          {a.videos.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-3 text-xl font-extrabold text-deep">Video liên quan từ kênh Duy Vo</h2>
              <div className="grid gap-4 sm:grid-cols-2">{a.videos.map((v) => <LiteYouTube key={v.youtubeId} id={v.youtubeId} title={v.title} start={v.startSeconds} />)}</div>
            </section>
          )}
          <section className="mt-10">
            <h2 className="mb-3 text-xl font-extrabold text-deep">Đọc tiếp trong chuỗi bộ 3</h2>
            <div className="grid gap-3 sm:grid-cols-2">{a.related.map((r) => <ArticleCard key={r.slug} a={r} />)}</div>
          </section>
        </article>
        {!embed && toc.length > 0 && (
          <aside className="hidden lg:block"><nav className="sticky top-24 rounded-2xl bg-panel p-4 text-sm">
            <b className="mb-2 block text-deep">Trong bài</b>
            {toc.map((t) => <a key={t.id} href={`#${t.id}`} className="block py-1 text-soft hover:text-leaf">{t.text}</a>)}
          </nav></aside>
        )}
      </div>
    </>
  );
}
