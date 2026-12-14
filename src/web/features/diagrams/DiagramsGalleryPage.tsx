import { useMemo, useState } from "react";
import { Link } from "react-router";
import type { PublicDiagramDto } from "@shared/mermaidRpc";
import { normalizeVi } from "@shared/text";
import { usePublicDiagrams } from "../../shared/hooks/usePublicDiagrams";
import { useSeo } from "../../shared/hooks/useSeo";
import { ImageViewer, type ViewerImage } from "../../shared/ui/ImageViewer";
import {
  BUILT_IN_DIAGRAMS,
  VisualDiagramSpotlight,
} from "../../shared/ui/BuiltInEditorialDiagrams";

type EngineFilter = "all" | "infographic" | "mermaid";

function formatDateVi(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) return null;
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function DiagramGalleryCard({
  diagram,
  onZoom,
}: {
  diagram: PublicDiagramDto;
  onZoom: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const dateLabel = formatDateVi(diagram.updatedAt);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white">
      <button
        type="button"
        onClick={onZoom}
        disabled={failed || !diagram.hasPng}
        aria-label={`Phóng to sơ đồ: ${diagram.title}`}
        className="group relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-[#FBF9F5] p-4 text-left disabled:cursor-default"
      >
        {!failed && diagram.hasPng ? (
          <img
            src={diagram.embedUrl}
            alt={diagram.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex flex-col items-center justify-center px-4 text-center">
            <p className="text-sm font-bold text-deep">{diagram.title}</p>
            <p className="mt-1 text-xs text-soft">Ảnh xem trước đang được cập nhật</p>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col border-t border-black/8 p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-soft">
          <span className="font-semibold text-leaf">
            {diagram.engine === "infographic" ? "Infographic" : "Sơ đồ Mermaid"}
          </span>
          {diagram.diagramType && (
            <>
              <span aria-hidden="true">·</span>
              <span>{diagram.diagramType}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Phiên bản {diagram.version}</span>
          {dateLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{dateLabel}</span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 text-lg font-extrabold leading-snug text-deep">{diagram.title}</h3>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-black/8 pt-4 text-xs font-bold">
          {!failed && diagram.hasPng && (
            <button
              type="button"
              onClick={onZoom}
              className="text-deep underline-offset-4 hover:text-leaf hover:underline"
            >
              Phóng to xem chi tiết
            </button>
          )}
          {diagram.hasPng && (
            <a
              href={diagram.embedUrl}
              download={`${diagram.slug}.png`}
              className="text-leaf underline-offset-4 hover:underline"
            >
              Tải PNG
            </a>
          )}
          {diagram.svgUrl && (
            <a
              href={diagram.svgUrl}
              download={`${diagram.slug}.svg`}
              className="text-soft underline-offset-4 hover:text-deep hover:underline"
            >
              Tải SVG
            </a>
          )}
          <a
            href={diagram.ogUrl}
            download={`${diagram.slug}-1200x630.png`}
            className="ml-auto text-soft underline-offset-4 hover:text-deep hover:underline"
          >
            Bản chia sẻ 1200×630
          </a>
        </div>
      </div>
    </article>
  );
}

/** Kho sơ đồ & Infographic công khai: tự đồng bộ dự án bo3dinhduong từ mermaid.duyvo.win kèm 3 sơ đồ nền tảng. */
export function DiagramsGalleryPage() {
  useSeo(
    "Kho sơ đồ & Infographic",
    "Bộ sưu tập sơ đồ trực quan và infographic tiếng Việt về lịch dùng Bộ 3, chuỗi chất lượng kiểm nghiệm, mức bằng chứng và kiến thức tảo, cỏ lúa mì, Organic Greens.",
  );

  const { diagrams, loading, matchDiagram } = usePublicDiagrams();
  const [filter, setFilter] = useState<EngineFilter>("all");
  const [query, setQuery] = useState("");
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const counts = useMemo(() => {
    let infographic = 0;
    let mermaid = 0;
    for (const d of diagrams) {
      if (d.engine === "infographic") infographic += 1;
      else mermaid += 1;
    }
    return { all: diagrams.length, infographic, mermaid };
  }, [diagrams]);

  const filtered = useMemo(() => {
    const q = normalizeVi(query.trim());
    return diagrams.filter((d) => {
      if (filter !== "all" && d.engine !== filter) return false;
      if (!q) return true;
      return normalizeVi(`${d.title} ${d.slug} ${d.diagramType ?? ""}`).includes(q);
    });
  }, [diagrams, filter, query]);

  const viewerImages: ViewerImage[] = useMemo(
    () =>
      filtered
        .filter((d) => d.hasPng)
        .map((d) => ({ src: d.embedUrl, alt: d.title })),
    [filtered],
  );

  const openViewerFor = (slug: string) => {
    const idx = filtered.filter((d) => d.hasPng).findIndex((d) => d.slug === slug);
    if (idx >= 0) setViewerIndex(idx);
  };

  return (
    <main className="pb-16">
      {/* Phần mở đầu kiểu lưu trữ biên tập */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:pt-10">
        <div className="flex flex-col gap-4 border-b border-black/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-wider text-leaf">
              Bộ 3 dinh dưỡng xanh · Trực quan hoá kiến thức
            </p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-deep [text-wrap:balance] sm:text-4xl">
              Kho sơ đồ &amp; Infographic
            </h1>
            <p className="mt-2.5 text-[16px] leading-relaxed text-soft">
              Tổng hợp sơ đồ quy trình, lịch dùng hằng ngày và infographic tóm tắt ngắn gọn bằng tiếng Việt. Chạm vào từng hình để phóng to hoặc tải ảnh PNG lưu sẵn trong điện thoại.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm font-bold">
            <Link
              to="/kien-thuc"
              className="whitespace-nowrap rounded-xl border border-black/15 bg-white px-4 py-2.5 text-deep transition hover:border-deep/40"
            >
              Bản đồ kiến thức
            </Link>
            <Link
              to="/thu-vien-tai-lieu"
              className="whitespace-nowrap rounded-xl bg-deep px-4 py-2.5 text-white transition hover:brightness-110"
            >
              Thư viện tài liệu
            </Link>
          </div>
        </div>
      </section>

      {/* Bộ sưu tập đồng bộ tự động từ mermaid.duyvo.win (dự án bo3dinhduong) */}
      {(loading || diagrams.length > 0) && (
        <section className="mx-auto mt-8 max-w-6xl px-4" aria-label="Sơ đồ và Infographic mới nhất">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-leaf">
                Đồng bộ tự động từ kho trực quan Bộ 3
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-deep">
                Bộ sưu tập Infographic &amp; Sơ đồ{" "}
                {!loading && (
                  <span className="tabular-nums text-lg font-bold text-soft">({diagrams.length})</span>
                )}
              </h2>
            </div>

            {diagrams.length > 0 && (
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="inline-flex items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-black/10">
                  {(
                    [
                      ["all", `Tất cả (${counts.all})`],
                      ["infographic", `Infographic (${counts.infographic})`],
                      ["mermaid", `Mermaid (${counts.mermaid})`],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilter(k)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        filter === k ? "bg-deep text-white" : "text-soft hover:text-deep"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm sơ đồ…"
                  aria-label="Tìm kiếm sơ đồ"
                  className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm sm:w-56"
                />
              </div>
            )}
          </div>

          {loading ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2" aria-busy="true">
              <div className="h-72 animate-pulse rounded-2xl bg-black/6" />
              <div className="h-72 animate-pulse rounded-2xl bg-black/6" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-black/10 bg-white p-6 text-center text-sm text-soft">
              Không có sơ đồ khớp bộ lọc hiện tại.
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {filtered.map((d) => (
                <DiagramGalleryCard key={d.slug} diagram={d} onZoom={() => openViewerFor(d.slug)} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3 Sơ đồ hệ thống cốt lõi (tự nâng cấp sang ảnh live nếu có slug tương ứng trên mermaid.duyvo.win) */}
      <section className="mx-auto mt-12 max-w-6xl px-4" aria-label="Ba sơ đồ nền tảng Bộ 3">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-leaf">Kiến thức cốt lõi trong một cái nhìn</p>
          <h2 className="mt-1 text-2xl font-extrabold text-deep">
            Ba sơ đồ nền tảng của Bộ 3 dinh dưỡng xanh
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-soft">
            Dành cho người mới muốn nắm nhanh lịch dùng hằng ngày, chuỗi kiểm soát chất lượng 6 bước và cách trang đối chiếu bằng chứng khoa học trước khi đọc sâu từng bài.
          </p>
        </div>

        <div className="mt-2 space-y-8">
          {BUILT_IN_DIAGRAMS.map((item, idx) => {
            const live = matchDiagram({ slugs: item.matchSlugs, keywords: item.matchKeywords });
            return (
              <VisualDiagramSpotlight
                key={item.key}
                builtInKey={item.key}
                liveDiagram={live}
                eyebrow={`0${idx + 1}. ${item.subtitle}`}
                showGalleryLink={false}
              />
            );
          })}
        </div>
      </section>

      {viewerIndex !== null && viewerImages.length > 0 && (
        <ImageViewer
          images={viewerImages}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onIndex={(next) => setViewerIndex(next)}
        />
      )}
    </main>
  );
}
