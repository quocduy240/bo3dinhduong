import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { TOPICS, type EvidenceLevel, type Topic } from "@shared/contracts";
import { api, track } from "../../shared/api/client";
import { formatVideoTime } from "../videos/videoGuides";

interface UnifiedResult {
  query: string;
  articles: { slug: string; title: string; topic: Topic; snippet: string }[];
  videos: { youtubeId: string; title: string; topic: Topic; startSeconds: number }[];
  glossary: { term: string; definition: string }[];
  references: {
    id: number;
    title: string;
    authors: string;
    year: number;
    level: EvidenceLevel;
    topic: Topic;
    summaryVi: string;
    url: string | null;
  }[];
  diagrams: {
    slug: string;
    title: string;
    engine: "mermaid" | "infographic";
    embedUrl: string;
    builtIn?: boolean;
  }[];
}

type SearchTab = "all" | "articles" | "videos" | "glossary" | "references" | "diagrams";

const QUICK_QUERIES = [
  "vitamin K",
  "cách pha",
  "tuần đầu",
  "chlorella",
  "kiểm nghiệm",
  "thuốc chống đông",
];

const EMPTY: UnifiedResult = {
  query: "",
  articles: [],
  videos: [],
  glossary: [],
  references: [],
  diagrams: [],
};

/** Tìm kiếm hợp nhất 5 trong 1: Bài viết, Video (kèm mốc giờ), Thuật ngữ, Tài liệu khoa học và Sơ đồ. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<SearchTab>("all");
  const [data, setData] = useState<UnifiedResult>(EMPTY);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setData(EMPTY);
      setLoading(false);
      return;
    }
    setLoading(true);
    let cancelled = false;
    const t = setTimeout(() => {
      api<UnifiedResult>(`/search/unified?q=${encodeURIComponent(trimmed)}`)
        .then((res) => {
          if (!cancelled) {
            setData(res);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setData(EMPTY);
            setLoading(false);
          }
        });
      track("search", trimmed);
    }, 240);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q]);

  const counts = useMemo(
    () => ({
      all:
        data.articles.length +
        data.videos.length +
        data.glossary.length +
        data.references.length +
        data.diagrams.length,
      articles: data.articles.length,
      videos: data.videos.length,
      glossary: data.glossary.length,
      references: data.references.length,
      diagrams: data.diagrams.length,
    }),
    [data],
  );

  const tabs: [SearchTab, string][] = [
    ["all", `Tất cả (${counts.all})`],
    ["articles", `Bài viết (${counts.articles})`],
    ["videos", `Video (${counts.videos})`],
    ["glossary", `Thuật ngữ (${counts.glossary})`],
    ["references", `Tài liệu (${counts.references})`],
    ["diagrams", `Sơ đồ (${counts.diagrams})`],
  ];

  const hasQuery = q.trim().length >= 2;
  const show = (k: Exclude<SearchTab, "all">) => (tab === "all" || tab === k) && data[k].length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm toàn trang"
      className="fixed inset-0 z-50 bg-black/45 p-3 pt-[7vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="mx-auto flex max-h-[82vh] max-w-2xl flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-black/8 px-4 py-3">
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="shrink-0 text-soft"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setTab("all");
            }}
            placeholder="Tìm bài viết, video, thuật ngữ, nghiên cứu hoặc sơ đồ…"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-[16px] text-ink outline-none placeholder:text-soft/75"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                input.current?.focus();
              }}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-soft hover:bg-black/5 hover:text-deep"
            >
              Xoá
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm"
            className="rounded-lg border border-black/10 px-2.5 py-1 text-xs font-bold text-soft hover:text-deep"
          >
            Esc
          </button>
        </div>

        {/* Thanh lọc 5 nhóm nội dung */}
        {hasQuery && counts.all > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto border-b border-black/6 bg-paper/70 px-4 py-2 [scrollbar-width:none]">
            {tabs.map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  tab === k ? "bg-deep text-white" : "text-soft hover:bg-white hover:text-deep"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {!hasQuery ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-soft">Gợi ý tìm nhanh</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_QUERIES.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => setQ(kw)}
                      className="rounded-lg border border-black/12 bg-paper px-3 py-1.5 text-xs font-semibold text-deep transition hover:border-leaf hover:text-leaf"
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-2 border-t border-black/8 pt-4 sm:grid-cols-2">
                <Link
                  to="/lap-lich"
                  onClick={onClose}
                  className="rounded-xl border border-black/10 bg-panel/60 p-3 text-left transition hover:border-leaf"
                >
                  <b className="block text-sm text-deep">Lập lịch Bộ 3 &amp; Kiểm tra an toàn</b>
                  <span className="mt-0.5 block text-xs text-soft">
                    Chọn thói quen sinh hoạt &amp; cờ an toàn ra lịch tuần đầu trong 60 giây.
                  </span>
                </Link>
                <Link
                  to="/so-do"
                  onClick={onClose}
                  className="rounded-xl border border-black/10 bg-paper p-3 text-left transition hover:border-leaf"
                >
                  <b className="block text-sm text-deep">Kho sơ đồ &amp; Infographic</b>
                  <span className="mt-0.5 block text-xs text-soft">
                    Xem nhanh lịch uống, chuỗi chất lượng 6 bước và tải ảnh lưu điện thoại.
                  </span>
                </Link>
              </div>
            </div>
          ) : loading ? (
            <div className="space-y-2.5 py-2" aria-busy="true">
              <div className="h-12 animate-pulse rounded-xl bg-black/5" />
              <div className="h-12 animate-pulse rounded-xl bg-black/5" />
              <div className="h-12 animate-pulse rounded-xl bg-black/5" />
            </div>
          ) : counts.all === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-bold text-deep">Chưa tìm thấy mục khớp &ldquo;{q.trim()}&rdquo;</p>
              <p className="mt-1 text-xs text-soft">
                Thử từ khoá ngắn hơn (ví dụ: tảo, cỏ lúa mì, vitamin K, lợi khuẩn) hoặc mở công cụ lập lịch.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-bold">
                <Link
                  to="/lap-lich"
                  onClick={onClose}
                  className="rounded-lg bg-deep px-3.5 py-2 text-white"
                >
                  Mở công cụ lập lịch Bộ 3
                </Link>
                <Link
                  to="/kien-thuc"
                  onClick={onClose}
                  className="rounded-lg border border-black/15 px-3.5 py-2 text-deep"
                >
                  Xem bản đồ kiến thức
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {show("articles") && (
                <section>
                  <p className="mb-1.5 text-xs font-bold text-leaf">Bài viết chuyên sâu</p>
                  <ul className="space-y-1">
                    {data.articles.map((h) => (
                      <li key={h.slug}>
                        <Link
                          to={`/bai-viet/${h.slug}`}
                          onClick={onClose}
                          className="block rounded-xl p-2.5 transition hover:bg-panel/70"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <b className="text-sm text-deep">{h.title}</b>
                            <span className="text-[11px] text-soft">{TOPICS[h.topic]}</span>
                          </div>
                          {/* snippet do FTS5 tạo từ nội dung quản trị; chỉ giữ lại thẻ <mark> */}
                          <p
                            className="mt-0.5 line-clamp-2 text-xs text-soft"
                            dangerouslySetInnerHTML={{
                              __html: h.snippet.replace(/<(?!\/?mark>)[^>]*>/g, ""),
                            }}
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {show("videos") && (
                <section>
                  <p className="mb-1.5 text-xs font-bold text-leaf">Video kênh Duy Vo</p>
                  <ul className="space-y-1">
                    {data.videos.map((v) => (
                      <li key={v.youtubeId}>
                        <Link
                          to={`/video?v=${encodeURIComponent(v.youtubeId)}`}
                          onClick={onClose}
                          className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-panel/70"
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg`}
                            alt=""
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-11 w-20 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <b className="line-clamp-1 block text-sm text-deep">{v.title}</b>
                            <span className="text-xs text-soft">
                              {TOPICS[v.topic]}
                              {v.startSeconds > 0 ? ` · Mốc gợi ý ${formatVideoTime(v.startSeconds)}` : ""}
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {show("glossary") && (
                <section>
                  <p className="mb-1.5 text-xs font-bold text-leaf">Từ điển thuật ngữ</p>
                  <ul className="space-y-1">
                    {data.glossary.map((g) => (
                      <li key={g.term}>
                        <Link
                          to="/kien-thuc#tu-dien"
                          onClick={onClose}
                          className="block rounded-xl p-2.5 transition hover:bg-panel/70"
                        >
                          <b className="text-sm text-deep">{g.term}</b>
                          <p className="mt-0.5 line-clamp-2 text-xs text-soft">{g.definition}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {show("references") && (
                <section>
                  <p className="mb-1.5 text-xs font-bold text-leaf">Tài liệu &amp; Nghiên cứu khoa học</p>
                  <ul className="space-y-1">
                    {data.references.map((r) => (
                      <li key={r.id}>
                        <Link
                          to="/thu-vien-tai-lieu"
                          onClick={onClose}
                          className="block rounded-xl p-2.5 transition hover:bg-panel/70"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <b className="text-sm text-deep">{r.title}</b>
                            <span className="tabular-nums text-[11px] text-soft">{r.year}</span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-soft">{r.summaryVi}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {show("diagrams") && (
                <section>
                  <p className="mb-1.5 text-xs font-bold text-leaf">Sơ đồ &amp; Infographic</p>
                  <ul className="space-y-1">
                    {data.diagrams.map((d) => (
                      <li key={d.slug}>
                        <Link
                          to="/so-do"
                          onClick={onClose}
                          className="flex items-center justify-between gap-2 rounded-xl p-2.5 transition hover:bg-panel/70"
                        >
                          <span className="min-w-0">
                            <b className="line-clamp-1 block text-sm text-deep">{d.title}</b>
                            <span className="text-xs text-soft">
                              {d.engine === "infographic" ? "Infographic" : "Sơ đồ Mermaid"} · Xem trong Kho sơ đồ
                            </span>
                          </span>
                          <span className="shrink-0 text-xs font-bold text-leaf">Mở →</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
