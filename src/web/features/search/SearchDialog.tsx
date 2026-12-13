import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api, track } from "../../shared/api/client";

interface Hit { slug: string; title: string; snippet: string }

/** Tìm kiếm toàn văn (D1 FTS5), gõ không dấu vẫn ra kết quả, debounce 250 ms. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => { api<Hit[]>(`/search?q=${encodeURIComponent(q)}`).then(setHits).catch(() => setHits([])); track("search", q); }, 250);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Tìm kiếm" className="fixed inset-0 z-50 bg-black/40 p-3 pt-[10vh]" onClick={onClose}>
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm: tảo, cỏ lúa mì, lợi khuẩn, hàng thật…"
          className="w-full rounded-2xl border border-black/10 px-4 py-3 text-base outline-none focus:border-leaf" />
        <ul className="mt-3 max-h-[60vh] overflow-auto">
          {hits.map((h) => (
            <li key={h.slug}><Link to={`/bai-viet/${h.slug}`} onClick={onClose} className="block rounded-2xl p-3 hover:bg-panel">
              <b className="text-deep">{h.title}</b>
              {/* snippet do FTS5 tạo từ nội dung quản trị; chỉ chứa thẻ <mark> */}
              <p className="text-sm text-soft" dangerouslySetInnerHTML={{ __html: h.snippet.replace(/<(?!\/?mark>)[^>]*>/g, "") }} />
            </Link></li>
          ))}
          {q.length >= 2 && !hits.length && <li className="p-3 text-sm text-soft">Chưa có bài phù hợp. Thử từ khoá khác.</li>}
        </ul>
      </div>
    </div>
  );
}
