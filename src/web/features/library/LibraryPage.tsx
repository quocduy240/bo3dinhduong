import { useMemo, useState } from "react";
import type { EvidenceLevel, ReferenceDto } from "@shared/contracts";
import {
  LIBRARY_HERO_ILLUSTRATION,
  LIBRARY_TOPIC_ILLUSTRATIONS,
  LIBRARY_TOPIC_ORDER,
  type LibraryGroupKey,
  type LibraryIllustration,
  type LibraryTopicKey,
} from "@shared/libraryMedia";
import { normalizeVi } from "@shared/text";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";

export const LEVELS: Record<EvidenceLevel, [string, string]> = {
  "kha-vung": ["Khá vững", "#2f8f4e"],
  "trung-binh": ["Trung bình", "#a47e11"],
  "han-che": ["Hạn chế", "#c46818"],
  "rat-han-che": ["Rất hạn chế", "#b5432b"],
  "quan-diem": ["Sách, quan điểm", "#526575"],
};

const GROUPS: Record<LibraryGroupKey, string> = {
  all: "Tất cả",
  tao: "Tảo",
  co: "Cỏ lúa mì",
  greens: "Greens, diệp lục, lợi khuẩn",
  "loi-song": "Lối sống, sách",
};

const EVIDENCE_ORDER: EvidenceLevel[] = ["kha-vung", "trung-binh", "han-che", "rat-han-che", "quan-diem"];

function LibraryFigure({
  item,
  className = "",
  eager = false,
}: {
  item: LibraryIllustration;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-panel px-4 text-center text-deep/80 ${className}`}
        role="img"
        aria-label={item.alt}
      >
        <svg
          aria-hidden="true"
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opacity-60"
        >
          <path d="M12 22c4.5-2.5 8-6.5 8-12 0-3-1.5-5.5-4-7-2.5 1.5-4 4-4 7 0-3-1.5-5.5-4-7-2.5 1.5-4 4-4 7 0 5.5 3.5 9.5 8 12Z" />
          <path d="M12 10v12" />
        </svg>
        <span className="mt-2 text-xs font-semibold">{item.shortTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={item.url}
      alt={item.alt}
      width={item.width}
      height={item.height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`block h-full w-full object-cover ${className}`}
    />
  );
}

function ReferenceCard({ r, showTopic }: { r: ReferenceDto; showTopic: boolean }) {
  const [lv, color] = LEVELS[r.level];
  const topicMeta = (LIBRARY_TOPIC_ILLUSTRATIONS as Partial<Record<string, LibraryIllustration>>)[r.topic];

  return (
    <article className="flex flex-col justify-between gap-3 rounded-2xl border border-black/10 bg-white p-5 transition-colors hover:border-deep/25">
      <div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-soft">
          <span className="font-bold" style={{ color }}>
            Mức: {lv}
          </span>
          <span aria-hidden="true">·</span>
          <span>{r.kind}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums font-medium text-ink/75">{r.year}</span>
          {showTopic && topicMeta && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-deep/80">{topicMeta.label}</span>
            </>
          )}
        </div>

        <h3 className="mt-2 text-[17px] font-bold leading-snug text-deep">{r.title}</h3>
        <p className="mt-1 text-sm text-soft">
          {r.authors} <span aria-hidden="true">·</span> {r.venue}
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-ink/90">{r.summaryVi}</p>
      </div>

      {r.url && (
        <div className="border-t border-black/6 pt-3">
          <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-bold text-leaf underline-offset-4 hover:underline"
          >
            <span>Xem tài liệu gốc</span>
            <svg
              aria-hidden="true"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        </div>
      )}
    </article>
  );
}

export function LibraryPage() {
  useSeo(
    "Thư viện tài liệu khoa học",
    "Nghiên cứu, sách và khuyến cáo về tảo, cỏ lúa mì non, siêu thực phẩm; có mức bằng chứng và đường dẫn gốc.",
  );
  const { data, error } = useApi<ReferenceDto[]>("/references");
  const [g, setG] = useState<LibraryGroupKey>("all");
  const [q, setQ] = useState("");

  const countsByTopic = useMemo(() => {
    const counts: Record<LibraryTopicKey, number> = { tao: 0, co: 0, greens: 0, "loi-song": 0 };
    for (const r of data ?? []) {
      if (r.topic in counts) counts[r.topic as LibraryTopicKey] += 1;
    }
    return counts;
  }, [data]);

  const rows = useMemo(() => {
    const nq = normalizeVi(q.trim());
    return (data ?? []).filter(
      (r) =>
        (g === "all" || r.topic === g) &&
        (!nq || normalizeVi(`${r.title} ${r.authors} ${r.venue} ${r.summaryVi} ${r.kind} ${r.year}`).includes(nq)),
    );
  }, [data, g, q]);

  const groupedSections = useMemo(() => {
    if (g !== "all" || q.trim().length > 0) return null;
    const byTopic = new Map<LibraryTopicKey, ReferenceDto[]>();
    for (const k of LIBRARY_TOPIC_ORDER) byTopic.set(k, []);
    const others: ReferenceDto[] = [];
    for (const r of rows) {
      if (byTopic.has(r.topic as LibraryTopicKey)) {
        byTopic.get(r.topic as LibraryTopicKey)!.push(r);
      } else {
        others.push(r);
      }
    }
    return {
      sections: LIBRARY_TOPIC_ORDER.map((k) => ({
        key: k,
        meta: LIBRARY_TOPIC_ILLUSTRATIONS[k],
        items: byTopic.get(k) ?? [],
      })).filter((s) => s.items.length > 0),
      others,
    };
  }, [g, q, rows]);

  const totalRefs = data?.length ?? 0;
  const activeMeta = g !== "all" ? LIBRARY_TOPIC_ILLUSTRATIONS[g] : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      {/* Phần mở đầu biên tập kèm ảnh minh hoạ chính */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-bold tracking-wider text-leaf">Lưu trữ tư liệu đối chiếu</p>
            <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-deep [text-wrap:balance] sm:text-4xl">
              Thư viện tài liệu khoa học
            </h1>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-soft">
              Duy Vo lưu lại tài liệu gốc để bà con tự kiểm chứng. Các nghiên cứu nói về thành phần sinh học, không phải về một sản phẩm thương mại cụ thể.
            </p>
          </div>

          <div className="mt-6 border-t border-black/10 pt-4">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm text-ink">
              <div>
                <span className="tabular-nums text-lg font-extrabold text-deep">{totalRefs || "—"}</span>{" "}
                <span className="text-soft">tài liệu gốc</span>
              </div>
              <div>
                <span className="tabular-nums text-lg font-extrabold text-deep">{LIBRARY_TOPIC_ORDER.length}</span>{" "}
                <span className="text-soft">nhóm chuyên đề</span>
              </div>
              <div className="text-xs text-soft">Cập nhật định kỳ từ PubMed, USDA, FDA, WHO &amp; MSK</div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-soft">
              <span className="font-semibold text-ink/75">Thang bằng chứng:</span>
              {EVIDENCE_ORDER.map((lv) => {
                const [label, color] = LEVELS[lv];
                return (
                  <span key={lv} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span className="inline-block h-2 w-2 rounded-xs" style={{ backgroundColor: color }} aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <figure className="overflow-hidden rounded-2xl border border-black/10 bg-white lg:col-span-5">
          <div className="aspect-[16/9] w-full overflow-hidden bg-panel lg:h-full lg:min-h-[250px] lg:aspect-auto">
            <LibraryFigure item={LIBRARY_HERO_ILLUSTRATION} eager />
          </div>
        </figure>
      </section>

      {/* Mục lục trực quan 4 chuyên đề kèm ảnh minh hoạ gọn nhẹ lưu R2 */}
      <section aria-label="Chuyên đề thư viện" className="mt-8 border-t border-black/10 pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-extrabold text-deep">Khám phá theo nhóm thành phần</h2>
          {g !== "all" && (
            <button
              type="button"
              onClick={() => setG("all")}
              className="text-sm font-semibold text-leaf underline-offset-4 hover:underline"
            >
              Xem tất cả chuyên đề
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LIBRARY_TOPIC_ORDER.map((topicKey, idx) => {
            const meta = LIBRARY_TOPIC_ILLUSTRATIONS[topicKey];
            const active = g === topicKey;
            const count = countsByTopic[topicKey];
            return (
              <button
                key={topicKey}
                type="button"
                aria-pressed={active}
                onClick={() => setG((cur) => (cur === topicKey ? "all" : topicKey))}
                className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200 ${
                  active
                    ? "border-deep bg-white ring-2 ring-deep/20"
                    : "border-black/10 bg-white hover:border-deep/35"
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-panel">
                  <LibraryFigure
                    item={meta}
                    className="transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-soft">
                    <span className="tabular-nums font-semibold">0{idx + 1}</span>
                    <span className="tabular-nums">{count} tài liệu</span>
                  </div>
                  <h3 className="mt-1 text-[15px] font-extrabold leading-snug text-deep">
                    {meta.shortTitle}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-soft">
                    {meta.caption}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Thanh lọc & tìm kiếm */}
      <section aria-label="Bộ lọc và tìm kiếm" className="mt-8 border-t border-black/10 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {(Object.keys(GROUPS) as LibraryGroupKey[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setG(k)}
                aria-pressed={g === k}
                className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  g === k
                    ? "bg-deep text-white"
                    : "border border-black/12 bg-white text-ink hover:border-deep/35"
                }`}
              >
                {GROUPS[k]}
              </button>
            ))}
          </div>

          <div className="relative w-full md:max-w-sm">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm tác giả, tiêu đề, từ khoá…"
              aria-label="Tìm kiếm tài liệu khoa học"
              className="w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-[15px] placeholder:text-soft/75 focus:border-deep focus:outline-none"
            />
          </div>
        </div>

        <p className="mt-3 text-xs text-soft tabular-nums">
          {data
            ? `Đang hiển thị ${rows.length} / ${totalRefs} tài liệu${g !== "all" ? ` trong mục "${GROUPS[g]}"` : ""}${q.trim() ? ` khớp "${q.trim()}"` : ""}.`
            : "Đang tải danh mục tài liệu…"}
        </p>
      </section>

      {/* Trạng thái lỗi / tải */}
      {error && (
        <div className="mt-6 rounded-2xl border border-[#c46818]/30 bg-[#fff6ec] p-5 text-sm text-[#9a4d09]">
          Không tải được danh sách tài liệu lúc này. Vui lòng tải lại trang sau giây lát.
        </div>
      )}

      {!data && !error && (
        <div className="mt-6 grid gap-4 md:grid-cols-2" aria-busy="true">
          <div className="h-44 animate-pulse rounded-2xl bg-black/5" />
          <div className="h-44 animate-pulse rounded-2xl bg-black/5" />
          <div className="h-44 animate-pulse rounded-2xl bg-black/5" />
          <div className="h-44 animate-pulse rounded-2xl bg-black/5" />
        </div>
      )}

      {/* Nội dung chính: nhóm theo từng mục kèm ảnh minh hoạ hoặc hiển thị chuyên đề đang chọn */}
      {data && rows.length === 0 && (
        <div className="mt-6 rounded-2xl border border-black/10 bg-white p-8 text-center">
          <p className="text-base font-bold text-deep">Không tìm thấy tài liệu phù hợp</p>
          <p className="mt-1 text-sm text-soft">Thử từ khoá ngắn hơn hoặc chuyển về xem toàn bộ thư viện.</p>
          <button
            type="button"
            onClick={() => {
              setG("all");
              setQ("");
            }}
            className="mt-4 rounded-full bg-deep px-5 py-2 text-sm font-bold text-white"
          >
            Xoá bộ lọc
          </button>
        </div>
      )}

      {data && groupedSections && (
        <div className="mt-8 space-y-12">
          {groupedSections.sections.map((section, idx) => (
            <section
              key={section.key}
              id={`nhom-${section.key}`}
              className={idx > 0 ? "border-t border-black/10 pt-10" : ""}
            >
              <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr] md:grid-cols-[220px_1fr]">
                <figure className="overflow-hidden rounded-xl border border-black/10 bg-panel">
                  <div className="aspect-[4/3] w-full">
                    <LibraryFigure item={section.meta} />
                  </div>
                </figure>
                <div>
                  <p className="text-xs font-bold text-leaf tabular-nums">
                    0{idx + 1} · {section.items.length} tài liệu
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-deep">{section.meta.shortTitle}</h2>
                  <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-soft">
                    {section.meta.subtitle}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {section.items.map((r) => (
                  <ReferenceCard key={r.id} r={r} showTopic={false} />
                ))}
              </div>
            </section>
          ))}

          {groupedSections.others.length > 0 && (
            <section className="border-t border-black/10 pt-10">
              <h2 className="text-xl font-extrabold text-deep">Tài liệu bổ sung</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {groupedSections.others.map((r) => (
                  <ReferenceCard key={r.id} r={r} showTopic />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {data && !groupedSections && rows.length > 0 && (
        <div className="mt-6">
          {activeMeta && (
            <div className="mb-6 grid items-center gap-5 rounded-2xl border border-black/10 bg-white p-4 sm:grid-cols-[200px_1fr] sm:p-5">
              <figure className="overflow-hidden rounded-xl bg-panel">
                <div className="aspect-[4/3] w-full">
                  <LibraryFigure item={activeMeta} />
                </div>
              </figure>
              <div>
                <p className="text-xs font-bold text-leaf tabular-nums">
                  Chuyên đề · {rows.length} tài liệu
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-deep">{activeMeta.shortTitle}</h2>
                <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-soft">
                  {activeMeta.subtitle}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((r) => (
              <ReferenceCard key={r.id} r={r} showTopic={g === "all"} />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
