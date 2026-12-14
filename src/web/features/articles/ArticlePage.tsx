import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import type { ArticleDetail, GlossaryTerm } from "@shared/contracts";
import { TOPICS } from "@shared/contracts";
import { expandDiagramShortcodes } from "@shared/diagramShortcode";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";
import { useArticleEnhancer } from "../../shared/hooks/useArticleEnhancer";
import { useReadingProgress } from "../../shared/hooks/useReadingProgress";
import { ProductConsultBlock } from "../../shared/ui/ProductConsultBlock";
import { ConsultButton } from "../../shared/ui/ConsultButton";
import { LiteYouTube } from "../../shared/ui/LiteYouTube";
import { ArticleCard } from "./ArticleCard";
import { ImageViewer, type ViewerImage } from "../../shared/ui/ImageViewer";
import { AuthorBox } from "../../shared/ui/AuthorBox";
import { useWatermarkText } from "../../shared/hooks/usePublicSettings";
import { useReaderPrefs, type FontScale } from "../../shared/hooks/useReaderPrefs";

export function ArticlePage({ embed = false }: { embed?: boolean }) {
  const { slug = "" } = useParams();
  const { data: a, error } = useApi<ArticleDetail>(`/articles/${slug}`);
  const { data: glossary } = useApi<GlossaryTerm[]>("/glossary");
  const body = useRef<HTMLDivElement>(null);
  const progress = useReadingProgress(slug);
  useSeo(a?.title ?? "", a?.excerpt);
  const wm = useWatermarkText();
  const { fontScale, setFontScale, isSaved, toggleSaved } = useReaderPrefs();
  const [images, setImages] = useState<ViewerImage[]>([]);
  const [viewer, setViewer] = useState<number | null>(null);
  const [diagramZoom, setDiagramZoom] = useState<ViewerImage | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [shareNote, setShareNote] = useState("");

  const renderedHtml = useMemo(() => (a ? expandDiagramShortcodes(a.contentHtml) : undefined), [a]);
  const onZoomDiagram = useCallback((src: string, alt: string) => setDiagramZoom({ src, alt }), []);
  useArticleEnhancer(body, renderedHtml, glossary, wm, { onZoomDiagram });

  // Ảnh trong bài: bấm để xem toàn màn hình (đọc rõ nhãn thật)
  useEffect(() => {
    const root = body.current;
    if (!root || !a) return;
    const els = [...root.querySelectorAll<HTMLImageElement>("img")].filter((i) => !i.closest("figure.vid, figure.bo3-diagram, a"));
    setImages(els.map((i) => ({ src: i.getAttribute("src") ?? "", alt: i.alt })));
    const offs = els.map((el, idx) => {
      el.classList.add("zoomable"); el.tabIndex = 0; el.setAttribute("role", "button");
      el.setAttribute("aria-label", `Phóng to ảnh: ${el.alt}`);
      const open = () => setViewer(idx);
      const key = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } };
      el.addEventListener("click", open); el.addEventListener("keydown", key);
      return () => { el.removeEventListener("click", open); el.removeEventListener("keydown", key); };
    });
    // Bảng: gắn nhãn cột cho từng ô để trên điện thoại hiển thị thành thẻ
    // Bảng soạn trong trình soạn thảo trực quan: bọc .tbl và đưa hàng tiêu đề vào thead
    root.querySelectorAll<HTMLTableElement>("table").forEach((t) => {
      if (t.closest(".tbl")) return;
      const first = t.querySelector("tr");
      if (!t.tHead && first && first.children.length && [...first.children].every((c) => c.tagName === "TH")) t.createTHead().appendChild(first);
      const wrap = document.createElement("div");
      wrap.className = "tbl";
      t.replaceWith(wrap);
      wrap.appendChild(t);
    });
    root.querySelectorAll<HTMLTableElement>(".tbl table").forEach((t) => {
      const heads = [...t.querySelectorAll("thead th")].map((th) => th.textContent?.trim() ?? "");
      if (heads.length < 3) return;
      t.classList.add("cards");
      t.querySelectorAll("tbody tr").forEach((tr) => {
        let col = 0;
        tr.querySelectorAll<HTMLTableCellElement>("td,th").forEach((td) => {
          const span = td.colSpan || 1;
          const label = heads.slice(col, col + span).filter(Boolean).join(" · ");
          if (col > 0 && label) td.dataset.label = label;
          col += span;
        });
      });
    });
    return () => offs.forEach((f) => f());
  }, [a]);

  const toc = useMemo(() => [...(a?.contentHtml.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g) ?? [])].map((m) => ({ id: m[1]!, text: m[2]!.replace(/<[^>]+>/g, "") })), [a]);

  const shareArticle = async () => {
    if (!a) return;
    const url = location.href;
    const text = `${a.title} — ${a.excerpt}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: a.title, text: a.excerpt, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setShareNote("Đã chép link gửi Zalo");
      setTimeout(() => setShareNote(""), 2500);
    } catch {
      /* người dùng huỷ chia sẻ */
    }
  };

  if (error) return <p className="mx-auto max-w-3xl p-6">Không tìm thấy bài viết. <Link className="text-leaf underline" to="/kien-thuc">Xem bản đồ kiến thức</Link></p>;
  if (!a) return <div className="mx-auto max-w-3xl animate-pulse space-y-4 p-6"><div className="h-8 w-3/4 rounded bg-black/10" /><div className="h-4 rounded bg-black/10" /><div className="h-4 w-5/6 rounded bg-black/10" /></div>;

  const saved = isSaved(a.slug);

  return (
    <>
      {!embed && <div className="fixed inset-x-0 top-14 z-20 h-1 bg-transparent"><div className="h-full bg-sun transition-[width]" style={{ width: `${progress}%` }} /></div>}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-leaf">{TOPICS[a.topic]}{a.isPillar ? " · Bài trụ cột" : ""}</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight text-deep sm:text-4xl">{a.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-soft">
            <img src="/media/img/duy-vo-chan-dung.jpg" alt="Duy Vo" width="36" height="36" decoding="async" className="h-9 w-9 rounded-full object-cover" />
            <span>Biên soạn và cá nhân hoá bởi <b className="text-ink">Duy Vo</b></span>
            <span>Cập nhật {new Date(a.updatedAt).toLocaleDateString("vi-VN")}</span><span>{a.readingMinutes} phút đọc</span>
          </div>
          {!embed && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-black/10 py-2.5 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-soft">Cỡ chữ</span>
                <div className="inline-flex rounded-lg border border-black/10 bg-white p-0.5" role="group" aria-label="Điều chỉnh cỡ chữ">
                  {([["sm", "A−"], ["md", "Chuẩn"], ["lg", "A+"]] as [FontScale, string][]).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFontScale(key)}
                      aria-pressed={fontScale === key}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-bold transition ${fontScale === key ? "bg-deep text-white" : "text-soft hover:text-deep"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleSaved({ slug: a.slug, title: a.title, readingMinutes: a.readingMinutes })}
                  aria-pressed={saved}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold transition ${saved ? "border-leaf bg-panel text-deep" : "border-black/10 bg-white text-ink hover:border-leaf"}`}
                >
                  <span aria-hidden>{saved ? "★" : "☆"}</span>
                  {saved ? "Đã lưu đọc sau" : "Lưu đọc sau"}
                </button>
                <button
                  type="button"
                  onClick={shareArticle}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-ink transition hover:border-leaf hover:text-leaf"
                >
                  <span aria-hidden>↗</span>
                  {shareNote || "Chia sẻ / Gửi Zalo"}
                </button>
              </div>
            </div>
          )}
          {/* Nội dung do quản trị soạn (đã xác thực token), hiển thị dưới CSP nghiêm ngặt */}
          <div ref={body} data-scale={fontScale} className="prose-bo3 mt-6" dangerouslySetInnerHTML={{ __html: renderedHtml ?? "" }} />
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
          {a.showProductBlock ? <ProductConsultBlock medium={`bai-viet-${a.slug}`} /> : (
            <aside className="my-10 rounded-3xl bg-panel p-6">
              <p className="text-lg font-extrabold text-deep">Muốn bắt đầu thay đổi bữa ăn từ hôm nay?</p>
              <p className="mt-1 text-soft">Tư vấn viên Thực Dưỡng Phúc Thọ gợi ý thực đơn thực dưỡng đơn giản, hợp với gia đình bạn.</p>
              <ConsultButton medium={`bai-viet-${a.slug}`} healthSensitive label="Xin thực đơn thực dưỡng" className="mt-4 w-full sm:w-auto" />
            </aside>
          )}
          {a.videos.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-3 text-xl font-extrabold text-deep">Video liên quan từ kênh Duy Vo</h2>
              <div className="grid gap-4 sm:grid-cols-2">{a.videos.map((v) => <LiteYouTube key={v.youtubeId} id={v.youtubeId} title={v.title} start={v.startSeconds} />)}</div>
            </section>
          )}
          {!embed && <AuthorBox updatedAt={a.updatedAt} />}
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
      {!embed && toc.length > 2 && (
        <>
          <button onClick={() => setTocOpen(true)} aria-label="Mục lục bài viết"
            className="fixed bottom-[126px] right-3 z-30 flex items-center gap-1.5 rounded-full bg-deep px-4 py-2.5 text-sm font-bold text-white shadow-lg lg:hidden">
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M4 6h16M4 12h16M4 18h10" /></svg>Mục lục
          </button>
          {tocOpen && (
            <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setTocOpen(false)}>
              <nav onClick={(e) => e.stopPropagation()} className="absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
                <div className="mb-3 flex items-center justify-between"><b className="text-lg text-deep">Trong bài này</b>
                  <button onClick={() => setTocOpen(false)} aria-label="Đóng" className="grid h-9 w-9 place-items-center rounded-full bg-panel">✕</button></div>
                {toc.map((t, i) => (
                  <a key={t.id} href={`#${t.id}`} onClick={() => setTocOpen(false)} className="flex gap-3 border-b border-black/5 py-3 text-[15px] text-ink">
                    <span className="w-6 shrink-0 font-bold text-leaf">{i + 1}</span>{t.text}</a>
                ))}
              </nav>
            </div>
          )}
        </>
      )}
      {viewer !== null && images.length > 0 && <ImageViewer images={images} index={viewer} onIndex={setViewer} onClose={() => setViewer(null)} />}
      {diagramZoom && <ImageViewer images={[diagramZoom]} index={0} onIndex={() => {}} onClose={() => setDiagramZoom(null)} />}
    </>
  );
}
