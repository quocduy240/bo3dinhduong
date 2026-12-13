import { useMemo, useState } from "react";
import { TOPICS, type ArticleSummary, type GlossaryTerm, type Paginated, type Topic } from "@shared/contracts";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";
import { ArticleCard } from "../articles/ArticleCard";
import { normalizeVi } from "@shared/text";

/** Bản đồ kiến thức: mọi bài theo chủ đề + từ điển. Người đọc chọn đường đi sâu mà không cần rời trang. */
export function KnowledgePage() {
  useSeo("Bản đồ kiến thức", "Toàn bộ bài viết theo chủ đề và từ điển thuật ngữ về bộ 3 dinh dưỡng.");
  const { data } = useApi<Paginated<ArticleSummary>>("/articles?limit=50");
  const { data: gl } = useApi<GlossaryTerm[]>("/glossary");
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const m = new Map<Topic, ArticleSummary[]>();
    for (const a of data?.items ?? []) m.set(a.topic, [...(m.get(a.topic) ?? []), a]);
    return [...m.entries()];
  }, [data]);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep">Bản đồ kiến thức</h1>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[["Mới tìm hiểu", "Vì sao là bộ 3 → Organic Greens → Cỏ lúa mì → Tảo"], ["Muốn kiểm chứng", "Thư viện tài liệu → phần Nghiên cứu trong từng bài"], ["Muốn chọn đúng hàng", "Đọc nhãn thật → Tảo chuẩn Mỹ → Nhận biết hàng thật"]].map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-deep p-4 text-white"><b className="block text-sun">{t}</b>{d}</div>))}
      </div>
      {groups.map(([topic, list]) => (
        <section key={topic} className="mt-8"><h2 className="text-xl font-extrabold text-deep">{TOPICS[topic]}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => <ArticleCard key={a.slug} a={a} />)}</div></section>
      ))}
      <section className="mt-10" id="tu-dien">
        <h2 className="text-xl font-extrabold text-deep">Từ điển thuật ngữ</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm thuật ngữ…" className="mt-3 w-full rounded-2xl border border-black/10 px-4 py-3" />
        <dl className="mt-3 grid gap-x-6 sm:grid-cols-2">
          {gl?.filter((t) => !q || normalizeVi(t.term + t.definition).includes(normalizeVi(q))).map((t) => (
            <div key={t.term} className="border-b border-black/10 py-3"><dt className="font-extrabold text-leaf">{t.term}</dt><dd className="mt-0.5">{t.definition}</dd></div>))}
        </dl>
      </section>
    </main>
  );
}
