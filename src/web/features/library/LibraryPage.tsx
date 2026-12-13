import { useMemo, useState } from "react";
import type { EvidenceLevel, ReferenceDto } from "@shared/contracts";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";
import { normalizeVi } from "@shared/text";

export const LEVELS: Record<EvidenceLevel, [string, string]> = {
  "kha-vung": ["Khá vững", "#2f8f4e"], "trung-binh": ["Trung bình", "#c9a227"], "han-che": ["Hạn chế", "#d9822b"],
  "rat-han-che": ["Rất hạn chế", "#c0533a"], "quan-diem": ["Sách, quan điểm", "#6b7d8c"],
};
const GROUPS = { all: "Tất cả", tao: "Tảo", co: "Cỏ lúa mì", greens: "Greens, diệp lục, lợi khuẩn", "loi-song": "Lối sống, sách" } as const;

export function LibraryPage() {
  useSeo("Thư viện tài liệu khoa học", "Nghiên cứu, sách và khuyến cáo về tảo, cỏ lúa mì non, siêu thực phẩm; có mức bằng chứng và đường dẫn gốc.");
  const { data } = useApi<ReferenceDto[]>("/references");
  const [g, setG] = useState<keyof typeof GROUPS>("all");
  const [q, setQ] = useState("");
  const rows = useMemo(() => (data ?? []).filter((r) => (g === "all" || r.topic === g) && (!q || normalizeVi(JSON.stringify(r)).includes(normalizeVi(q)))), [data, g, q]);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep">Thư viện tài liệu khoa học</h1>
      <p className="mt-2 max-w-3xl text-soft">Duy Vo lưu lại tài liệu gốc để bà con tự kiểm chứng. Các nghiên cứu nói về thành phần, không phải về một sản phẩm thương mại cụ thể.</p>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((k) => (
          <button key={k} onClick={() => setG(k)} aria-pressed={g === k}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm ${g === k ? "border-deep bg-deep text-white" : "border-black/10"}`}>{GROUPS[k]}</button>
        ))}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tác giả, tiêu đề, từ khoá…" className="mt-3 w-full rounded-2xl border border-black/10 px-4 py-3" />
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {rows.map((r) => { const [lv, color] = LEVELS[r.level]; return (
          <div key={r.id} className="flex flex-col gap-1.5 rounded-2xl border border-black/10 bg-white p-4">
            <div className="flex flex-wrap gap-1.5 text-xs"><span className="rounded-full bg-panel px-2 py-0.5"><i className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: color }} />{lv}</span><span className="rounded-full bg-panel px-2 py-0.5">{r.kind}</span><span className="rounded-full bg-panel px-2 py-0.5">{r.year}</span></div>
            <b className="leading-snug text-deep">{r.title}</b><span className="text-sm text-soft">{r.authors} · {r.venue}</span>
            <p className="text-[15px]">{r.summaryVi}</p>
            {r.url && <a href={r.url} target="_blank" rel="noopener" className="mt-auto text-sm font-bold text-leaf">Xem tài liệu gốc</a>}
          </div>); })}
      </div>
    </main>
  );
}
