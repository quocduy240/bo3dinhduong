import { useMemo, useState } from "react";
import { Link } from "react-router";
import { TOPICS, type ArticleSummary, type EvidenceLevel, type GlossaryTerm, type Paginated, type ReferenceDto, type Topic, type VideoDto } from "@shared/contracts";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";
import { normalizeVi } from "@shared/text";
import { LiteYouTube } from "../../shared/ui/LiteYouTube";
import { usePublicDiagrams } from "../../shared/hooks/usePublicDiagrams";
import { BUILT_IN_DIAGRAMS, VisualDiagramSpotlight } from "../../shared/ui/BuiltInEditorialDiagrams";
import { LEVELS } from "../library/LibraryPage";
import { COMING, COMPARE, MYTHS, NUTRIENTS, PATHS, PRODUCT_TAG, QUALITY_CHAIN, SECTIONS, TOPIC_ICON } from "./data";

const H2 = ({ id, kicker, children }: { id: string; kicker: string; children: React.ReactNode }) => (
  <div id={id} className="scroll-mt-32">
    <span className="text-xs font-bold uppercase tracking-[.14em] text-leaf">{kicker}</span>
    <h2 className="mt-1 text-2xl font-extrabold text-deep sm:text-[28px]">{children}</h2>
  </div>
);

const letterOf = (s: string) => normalizeVi(s).charAt(0).toUpperCase();

/** Bản đồ kiến thức: lộ trình, so sánh, dưỡng chất, chất lượng, bằng chứng, hiểu lầm, chủ đề, sách và từ điển. */
export function KnowledgePage() {
  useSeo("Bản đồ kiến thức", "Lộ trình đọc, bảng so sánh bộ 3, dưỡng chất, chuỗi chất lượng, mức bằng chứng, hiểu lầm thường gặp và từ điển thuật ngữ.");
  const { data } = useApi<Paginated<ArticleSummary>>("/articles?limit=50");
  const { data: gl } = useApi<GlossaryTerm[]>("/glossary");
  const { data: refs } = useApi<ReferenceDto[]>("/references");
  const { data: vids } = useApi<VideoDto[]>("/videos/latest?limit=3");
  const { diagrams, matchDiagram } = usePublicDiagrams();
  const [q, setQ] = useState("");

  const dailyDiagram = useMemo(() => {
    const meta = BUILT_IN_DIAGRAMS[0]!;
    return matchDiagram({ slugs: meta.matchSlugs, keywords: meta.matchKeywords });
  }, [matchDiagram]);

  const qualityDiagram = useMemo(() => {
    const meta = BUILT_IN_DIAGRAMS[1]!;
    return matchDiagram({ slugs: meta.matchSlugs, keywords: meta.matchKeywords });
  }, [matchDiagram]);

  const byTopic = useMemo(() => {
    const m = new Map<Topic, ArticleSummary[]>();
    for (const a of data?.items ?? []) m.set(a.topic, [...(m.get(a.topic) ?? []), a]);
    return m;
  }, [data]);
  const levelCount = useMemo(() => {
    const c: Partial<Record<EvidenceLevel, number>> = {};
    for (const r of refs ?? []) c[r.level] = (c[r.level] ?? 0) + 1;
    return c;
  }, [refs]);
  const books = (refs ?? []).filter((r) => r.level === "quan-diem").slice(0, 6);
  const terms = useMemo(() => {
    const list = (gl ?? []).filter((t) => !q || normalizeVi(t.term + " " + t.definition).includes(normalizeVi(q)));
    return [...list].sort((a, b) => normalizeVi(a.term).localeCompare(normalizeVi(b.term)));
  }, [gl, q]);
  const letters = useMemo(() => [...new Set(terms.map((t) => letterOf(t.term)))], [terms]);
  const maxLevel = Math.max(1, ...Object.values(levelCount).map((n) => n ?? 0));

  const stats: [number | undefined, string, string][] = [
    [data?.items.length, "bài chuyên sâu", "#chu-de"],
    [refs?.length, "tài liệu tham khảo", "/thu-vien-tai-lieu"],
    [gl?.length, "thuật ngữ", "#tu-dien"],
    [NUTRIENTS.length, "nhóm dưỡng chất", "#duong-chat"],
  ];

  return (
    <main>
      {/* Mở đầu */}
      <section className="bg-deep text-white">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-10">
          <span className="text-xs font-bold uppercase tracking-[.14em] text-sun">Bộ 3 dinh dưỡng · Biên soạn bởi Duy Vo</span>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">Bản đồ kiến thức</h1>
          <p className="mt-3 max-w-2xl text-[17px] text-[#d5ead6]">Mọi điều cần biết về tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens, sắp xếp theo nhu cầu đọc. Mỗi ô dẫn thẳng tới đoạn cần đọc trong bài chuyên sâu.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map(([n, label, href]) => (
              <a key={label} href={href} className="rounded-2xl bg-white/10 p-4 transition hover:bg-white/15">
                <b className="block text-3xl font-extrabold text-sun">{n ?? "…"}</b><span className="text-sm text-[#d5ead6]">{label}</span>
              </a>))}
          </div>
        </div>
      </section>

      {/* Mục lục nổi */}
      <nav aria-label="Mục lục trang" className="sticky top-[57px] z-20 border-b border-black/5 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none]">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-sm font-semibold text-deep hover:border-leaf hover:text-leaf">{label}</a>))}
        </div>
      </nav>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-10">
        {/* Lộ trình */}
        <section>
          <H2 id="lo-trinh" kicker="Bắt đầu từ đâu">Bốn lộ trình đọc theo nhu cầu</H2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PATHS.map((p, i) => (
              <div key={p.title} className="flex flex-col rounded-2xl border border-black/10 bg-white p-5">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-sun font-extrabold text-deep">{i + 1}</span>
                <b className="mt-3 text-lg text-deep">{p.title}</b>
                <p className="mt-1 text-sm text-soft">{p.who}</p>
                <ol className="mt-4 space-y-2 border-l-2 border-panel pl-4">
                  {p.steps.map(([t, href]) => (
                    <li key={t} className="relative before:absolute before:-left-[21px] before:top-2 before:h-2 before:w-2 before:rounded-full before:bg-leaf">
                      <Link to={href} className="font-semibold text-deep hover:text-leaf">{t}</Link></li>))}
                </ol>
              </div>))}
          </div>
          <VisualDiagramSpotlight
            builtInKey="daily-schedule"
            liveDiagram={dailyDiagram}
            eyebrow="Sơ đồ tóm tắt nhanh · Lịch dùng hằng ngày"
          />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-leaf/30 bg-panel p-5">
            <div>
              <b className="block text-lg text-deep">Muốn tạo lịch dùng riêng theo khung giờ của bạn?</b>
              <p className="mt-0.5 text-sm text-soft">Chọn 4 câu hỏi trong 60 giây để nhận lịch làm quen 7 ngày, kiểm tra lưu ý an toàn và tải thẻ ảnh lưu máy.</p>
            </div>
            <Link to="/lap-lich" className="whitespace-nowrap rounded-full bg-deep px-5 py-2.5 text-sm font-bold text-white transition hover:bg-leaf">
              Mở công cụ lập lịch →
            </Link>
          </div>
        </section>

        {/* So sánh */}
        <section>
          <H2 id="bo-3" kicker="Nhìn nhanh">Bộ 3 trong một bảng</H2>
          <p className="mt-2 max-w-3xl text-soft">Ba sản phẩm bổ trợ cho nhau chứ không trùng nhau. Thông tin lấy từ nhãn gốc của nhà sản xuất.</p>
          <div className="mt-5 space-y-3 sm:hidden">
            {COMPARE.cols.map(([n, href], ci) => (
              <div key={n} className="rounded-2xl border border-black/10 bg-white p-4">
                <Link to={href} className="text-lg font-extrabold text-deep">{n}</Link>
                <dl className="mt-2 space-y-2 text-[15px]">
                  {COMPARE.rows.map(([label, cells]) => (
                    <div key={label}><dt className="text-xs font-bold uppercase text-soft">{label}</dt>
                      <dd>{cells[ci]!.startsWith("/") ? <Link to={cells[ci]!} className="font-semibold text-leaf underline">Xem ảnh nhãn</Link> : cells[ci]}</dd></div>))}
                </dl>
              </div>))}
          </div>
          <div className="mt-5 hidden overflow-x-auto rounded-2xl border border-black/10 bg-white sm:block">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead><tr className="bg-panel">
                <th className="w-40 p-3"><span className="sr-only">Tiêu chí</span></th>
                {COMPARE.cols.map(([n, href]) => <th key={n} className="p-3"><Link to={href} className="font-extrabold text-deep hover:text-leaf">{n}</Link></th>)}
              </tr></thead>
              <tbody>
                {COMPARE.rows.map(([label, cells]) => (
                  <tr key={label} className="border-t border-black/5 align-top">
                    <th className="p-3 text-sm font-bold text-soft">{label}</th>
                    {cells.map((c, i) => <td key={i} className="p-3">{c.startsWith("/") ? <Link to={c} className="font-semibold text-leaf underline">Xem ảnh nhãn</Link> : c}</td>)}
                  </tr>))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-soft">Cách phối hợp và giờ dùng: <Link to="/bai-viet/huong-dan-dung-bo-3" className="font-semibold text-leaf underline">Hướng dẫn dùng bộ 3 mỗi ngày</Link>.</p>
        </section>

        {/* Dưỡng chất */}
        <section>
          <H2 id="duong-chat" kicker="Bên trong có gì">Dưỡng chất chính và nằm ở đâu</H2>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            {Object.entries(PRODUCT_TAG).map(([k, [n, c]]) => <span key={k} className="rounded-full px-2.5 py-1 text-white" style={{ background: c }}>{n}</span>)}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {NUTRIENTS.map((n) => (
              <Link key={n.name} to={n.link} className="group rounded-2xl border border-black/10 bg-white p-4 transition hover:border-leaf">
                <div className="flex items-start justify-between gap-2">
                  <b className="text-deep group-hover:text-leaf">{n.name}</b>
                  <span className="flex shrink-0 gap-1">{n.in.map((k) => <span key={k} title={PRODUCT_TAG[k][0]} aria-label={PRODUCT_TAG[k][0]} className="h-3 w-3 rounded-full" style={{ background: PRODUCT_TAG[k][1] }} />)}</span>
                </div>
                <p className="mt-1 text-sm">{n.desc}</p>
                {n.note && <p className="mt-2 rounded-lg bg-[#fff6dc] px-2.5 py-1.5 text-sm text-[#7a5a00]">⚠ {n.note}</p>}
              </Link>))}
          </div>
        </section>

        {/* Chất lượng */}
        <section>
          <H2 id="chat-luong" kicker="Chất lượng là vàng">Chuỗi chất lượng: từ nguồn nuôi đến ly nước</H2>
          <VisualDiagramSpotlight
            builtInKey="quality-chain"
            liveDiagram={qualityDiagram}
            eyebrow={`Sơ đồ quy trình${diagrams.length ? ` · ${diagrams.length} sơ đồ trong kho` : ""}`}
          />
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {QUALITY_CHAIN.map((s, i) => (
              <li key={s.step}><Link to={s.link} className="flex h-full gap-3 rounded-2xl bg-panel p-4 transition hover:bg-[#e3f0dd]">
                <span className="text-3xl font-extrabold text-leaf/40">{String(i + 1).padStart(2, "0")}</span>
                <span><b className="block text-deep">{s.step}</b><span className="text-sm">{s.desc}</span></span>
              </Link></li>))}
          </ol>
        </section>

        {/* Bằng chứng */}
        <section>
          <H2 id="bang-chung" kicker="Đọc nghiên cứu cho đúng">Thư viện chia theo mức bằng chứng</H2>
          <p className="mt-2 max-w-3xl text-soft">Mỗi tài liệu được gắn một mức. Phân tích gộp nhiều thử nghiệm đáng tin hơn một nghiên cứu nhỏ; sách và quan điểm truyền thống được ghi riêng, không coi là bằng chứng.</p>
          <div className="mt-5 space-y-2.5 rounded-2xl border border-black/10 bg-white p-5">
            {(Object.entries(LEVELS) as [EvidenceLevel, [string, string]][]).map(([k, [label, color]]) => (
              <div key={k} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3 text-sm">
                <span className="font-semibold">{label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-panel"><span className="block h-full rounded-full" style={{ width: `${((levelCount[k] ?? 0) / maxLevel) * 100}%`, background: color }} /></span>
                <b className="text-right">{levelCount[k] ?? 0}</b>
              </div>))}
            <div className="flex flex-wrap gap-4 pt-2 text-sm font-semibold">
              <Link to="/thu-vien-tai-lieu" className="text-leaf underline">Mở thư viện tài liệu</Link>
              <Link to="/cach-bien-soan" className="text-leaf underline">Cách xếp mức bằng chứng</Link>
            </div>
          </div>
        </section>

        {/* Hiểu lầm */}
        <section>
          <H2 id="hieu-lam" kicker="Nói cho đúng">Hiểu lầm thường gặp</H2>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {MYTHS.map((m) => (
              <div key={m.myth} className="rounded-2xl border border-black/10 bg-white p-4">
                <p className="flex gap-2 font-semibold text-[#a3412b]"><span aria-hidden>✗</span><span>{m.myth}</span></p>
                <p className="mt-2 flex gap-2"><span aria-hidden className="font-bold text-leaf">✓</span><span>{m.fact} <Link to={m.link} className="font-semibold text-leaf underline">Đọc thêm</Link></span></p>
              </div>))}
          </div>
        </section>

        {/* Chủ đề */}
        <section>
          <H2 id="chu-de" kicker="Toàn bộ bài viết">Bảy chủ đề, một mạch kiến thức</H2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {(Object.keys(TOPICS) as Topic[]).map((t) => {
              const list = byTopic.get(t) ?? [];
              return (
                <div key={t} className="rounded-2xl border border-black/10 bg-white p-5">
                  <div className="flex items-center gap-3"><span className="text-2xl" aria-hidden>{TOPIC_ICON[t]}</span><b className="text-lg text-deep">{TOPICS[t]}</b>
                    <span className="ml-auto rounded-full bg-panel px-2.5 py-0.5 text-xs font-bold text-leaf">{list.length ? `${list.length} bài` : "Đang biên soạn"}</span></div>
                  <ul className="mt-3 space-y-2">
                    {list.map((a) => (
                      <li key={a.slug}><Link to={`/bai-viet/${a.slug}`} className="group block">
                        <span className="font-semibold text-deep group-hover:text-leaf">{a.title}</span>
                        <span className="block text-xs text-soft">{a.readingMinutes} phút đọc{a.isPillar ? " · Bài trụ cột" : ""}</span></Link></li>))}
                    {(COMING[t] ?? []).map((c) => (
                      <li key={c} className="flex items-start gap-2 text-soft"><span className="mt-0.5 shrink-0 rounded bg-panel px-1.5 py-0.5 text-[11px] font-bold uppercase">Sắp có</span>{c}</li>))}
                  </ul>
                </div>);
            })}
          </div>
        </section>

        {/* Sách và video */}
        <section>
          <H2 id="goc-nhin" kicker="Mở rộng tầm nhìn">Sách, góc nhìn thực dưỡng và video</H2>
          <p className="mt-2 max-w-3xl text-soft">Các sách dưới đây là quan điểm và triết lý ăn uống, giúp hiểu bối cảnh. Chúng không thay cho nghiên cứu khoa học.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((b) => (
              <div key={b.id} className="rounded-2xl border-l-4 border-[#6b7d8c] bg-white p-4 shadow-sm">
                <b className="text-deep">{b.title}</b>
                <span className="block text-xs text-soft">{b.authors} · {b.year}</span>
                <p className="mt-2 line-clamp-3 text-sm">{b.summaryVi}</p>
              </div>))}
          </div>
          <Link to="/thu-vien-tai-lieu" className="mt-3 inline-block font-semibold text-leaf underline">Xem tất cả sách trong thư viện</Link>
          {!!vids?.length && (
            <>
              <h3 className="mt-8 text-lg font-extrabold text-deep">Video mới từ kênh Duy Vo</h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">{vids.map((v) => <LiteYouTube key={v.youtubeId} id={v.youtubeId} title={v.title} start={v.startSeconds} />)}</div>
              <Link to="/video" className="mt-3 inline-block font-semibold text-leaf underline">Xem tất cả video</Link>
            </>)}
        </section>

        {/* Từ điển */}
        <section>
          <H2 id="tu-dien" kicker="Tra cứu">Từ điển thuật ngữ</H2>
          <div className="mt-4">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Tìm trong ${gl?.length ?? ""} thuật ngữ…`} aria-label="Tìm thuật ngữ" className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {letters.map((l) => <a key={l} href={`#chu-${l}`} className="grid h-8 w-8 place-items-center rounded-lg bg-white text-sm font-bold text-deep ring-1 ring-black/10 hover:bg-leaf hover:text-white">{l}</a>)}
            </div>
          </div>
          <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {terms.map((t, i) => {
              const l = letterOf(t.term);
              const first = i === 0 || letterOf(terms[i - 1]!.term) !== l;
              return (
                <div key={t.term} id={first ? `chu-${l}` : undefined} className="scroll-mt-32 border-b border-black/10 py-3">
                  <dt className="font-extrabold text-leaf">{t.term}</dt><dd className="mt-0.5">{t.definition}</dd>
                </div>);
            })}
          </dl>
          {!terms.length && gl && <p className="mt-3 text-soft">Chưa có thuật ngữ khớp. Thử từ khác.</p>}
        </section>
      </div>
    </main>
  );
}
