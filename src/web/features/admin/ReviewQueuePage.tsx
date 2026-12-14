import { useAdminSession } from "../../shared/hooks/useAdminSession";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { LEVELS } from "../library/LibraryPage";
import type { EvidenceLevel } from "@shared/contracts";
import { buildMermaidEditorUrl, type AdminGenerateDiagramResponse } from "@shared/mermaidRpc";

interface Item {
  id: number; title: string; authors: string; venue: string; year: number; url: string; kind: string; level: EvidenceLevel;
  summaryVi: string; updateParagraphVi: string; relatedArticleSlug: string | null; flags: string[];
}


/** Hàng chờ duyệt trên điện thoại: đọc bản nháp AI, sửa nếu cần, bấm Duyệt hoặc Bỏ. */
export function ReviewQueuePage() {
  const { googleOAuthConfigured, oauthError, checking, setToken, authHeaders, signedIn, refreshSession } = useAdminSession();
  const [items, setItems] = useState<Item[] | null>(null);
  const [msg, setMsg] = useState("");
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [generatedMap, setGeneratedMap] = useState<Record<number, { code: string; editorUrl: string; copied?: boolean }>>({});

  const call = useCallback(async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const r = await fetch(`/api/admin/updates${path}`, {
      credentials: "include",
      ...init,
      headers: { ...authHeaders, "Content-Type": "application/json" },
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j as { error?: { message?: string } }).error?.message ?? `Lỗi ${r.status}`);
    return j as T;
  }, [authHeaders.Authorization]);
  const load = useCallback(() => call<Item[]>("/queue").then(setItems).catch((e: Error) => setMsg(e.message)), [call]);
  useEffect(() => { if (signedIn) load(); }, [signedIn, load]);

  if (checking) return <p className="p-6 text-soft">Đang kiểm tra đăng nhập…</p>;

  if (!signedIn || (msg.includes("quản trị") && !items)) {
    return (
      <form className="mx-auto max-w-sm p-6" onSubmit={(e) => { e.preventDefault(); const t = new FormData(e.currentTarget).get("t") as string; setMsg(""); setToken(t); }}>
        <h1 className="text-2xl font-extrabold text-deep">Duyệt nội dung</h1>
        <GoogleSignInButton
          configured={googleOAuthConfigured}
          initialError={oauthError}
          onSuccess={async () => {
            setMsg("");
            return refreshSession();
          }}
        />
        <input name="t" type="password" autoComplete="current-password" placeholder="Mã quản trị dự phòng" className="mt-4 w-full rounded-2xl border px-4 py-3" />
        <button className="mt-3 w-full rounded-full bg-deep py-3 font-bold text-white">Vào</button>
        {msg && <p className="mt-3 text-sm text-red-700">{msg}</p>}
      </form>
    );
  }
  const decide = async (it: Item, action: "approve" | "reject") => {
    try {
      await call(`/queue/${it.id}`, { method: "POST", body: JSON.stringify({ action, summaryVi: it.summaryVi, updateParagraphVi: it.updateParagraphVi, relatedArticleSlug: it.relatedArticleSlug }) });
      setItems((xs) => xs?.filter((x) => x.id !== it.id) ?? null);
      setMsg(action === "approve" ? "Đã duyệt và đăng." : "Đã bỏ.");
    } catch (e) { setMsg((e as Error).message); }
  };
  const generateStudyDiagram = async (it: Item) => {
    setGeneratingId(it.id);
    setMsg("");
    try {
      const sourceText = [
        `Tóm tắt nghiên cứu khoa học bằng sơ đồ ngắn gọn tiếng Việt (không tuyên bố chữa bệnh):`,
        `Tiêu đề: ${it.title} (${it.year}, ${it.venue})`,
        `Mức bằng chứng: ${LEVELS[it.level][0]}`,
        `Tóm tắt: ${it.summaryVi}`,
        it.updateParagraphVi ? `Ghi chú bổ sung: ${it.updateParagraphVi}` : "",
      ].filter(Boolean).join("\n");
      const r = await fetch("/api/admin/diagrams/generate", {
        method: "POST",
        credentials: "include",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceText,
          kind: "flowchart",
          direction: "TD",
          language: "vi",
          detail: "compact",
        }),
      });
      const j = (await r.json().catch(() => ({}))) as Partial<AdminGenerateDiagramResponse> & { error?: { message?: string } };
      if (!r.ok || !j.code) {
        throw new Error(j.error?.message ?? `Không thể tạo sơ đồ (${r.status})`);
      }
      setGeneratedMap((m) => ({
        ...m,
        [it.id]: { code: j.code!, editorUrl: j.editorUrl || buildMermaidEditorUrl(j.code!) },
      }));
      setMsg("Đã tạo sơ đồ tóm tắt bằng AI — bạn có thể mở trực tiếp trong mermaid.duyvo.win để lưu.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setGeneratingId(null);
    }
  };
  const copyDiagramCode = async (id: number, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setGeneratedMap((m) => ({ ...m, [id]: { ...m[id]!, copied: true } }));
      setTimeout(() => {
        setGeneratedMap((m) => (m[id] ? { ...m, [id]: { ...m[id]!, copied: false } } : m));
      }, 2000);
    } catch {
      /* ignore */
    }
  };
  const edit = (id: number, patch: Partial<Item>) => setItems((xs) => xs?.map((x) => (x.id === id ? { ...x, ...patch } : x)) ?? null);
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-deep">Hàng chờ duyệt ({items?.length ?? 0})</h1>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            title="Mở trang chủ trong tab mới"
            className="inline-flex items-center gap-1 rounded-full border border-leaf/30 bg-panel px-3 py-1.5 text-sm font-semibold text-leaf transition hover:bg-leaf/15"
          >
            <span>Xem trang</span>
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
          <Link to="/admin" className="rounded-full border px-3 py-1.5 text-sm font-semibold text-deep">Bài &amp; Video</Link>
          <button onClick={() => call("/run", { method: "POST" }).then(load).catch((e: Error) => setMsg(e.message))} className="rounded-full border px-3 py-1.5 text-sm">Tìm nghiên cứu mới</button>
        </div>
      </div>
      {msg && <p className="mt-2 rounded-xl bg-panel p-2 text-sm">{msg}</p>}
      {items?.length === 0 && <p className="mt-6 text-soft">Không có mục nào chờ duyệt.</p>}
      {items?.map((it) => {
        const gen = generatedMap[it.id];
        return (
          <article key={it.id} className="mt-5 rounded-3xl border bg-white p-4 shadow-sm">
            <div className="flex flex-wrap gap-1.5 text-xs"><span className="rounded-full px-2 py-0.5 text-white" style={{ background: LEVELS[it.level][1] }}>{LEVELS[it.level][0]}</span><span className="rounded-full bg-panel px-2 py-0.5">{it.kind}</span><span className="rounded-full bg-panel px-2 py-0.5">{it.year}</span></div>
            <a href={it.url} target="_blank" rel="noopener" className="mt-2 block font-bold text-deep underline">{it.title}</a>
            <p className="text-xs text-soft">{it.authors} · {it.venue}</p>
            {it.flags.length > 0 && <ul className="mt-2 rounded-xl bg-[#fff1ec] p-2 text-sm text-[#a23b1c]">{it.flags.map((f) => <li key={f}>⚠ {f}</li>)}</ul>}
            <label className="mt-3 block text-sm font-bold">Tóm tắt cho Thư viện</label>
            <textarea value={it.summaryVi} onChange={(e) => edit(it.id, { summaryVi: e.target.value })} rows={3} className="mt-1 w-full rounded-xl border p-2 text-[15px]" />
            <label className="mt-2 block text-sm font-bold">Đoạn "Cập nhật mới" chèn vào bài: {it.relatedArticleSlug ?? "(không chèn)"}</label>
            <textarea value={it.updateParagraphVi} onChange={(e) => edit(it.id, { updateParagraphVi: e.target.value })} rows={4} className="mt-1 w-full rounded-xl border p-2 text-[15px]" />

            <div className="mt-3 rounded-2xl border border-black/10 bg-paper p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-deep">Sơ đồ tóm tắt nghiên cứu (Mermaid AI)</span>
                <button
                  type="button"
                  disabled={generatingId === it.id}
                  onClick={() => void generateStudyDiagram(it)}
                  className="rounded-full border border-leaf/40 bg-white px-3 py-1 text-xs font-bold text-leaf hover:bg-panel disabled:opacity-50"
                >
                  {generatingId === it.id ? "Đang tạo sơ đồ…" : gen ? "Tạo lại sơ đồ AI" : "Tạo sơ đồ tóm tắt (AI)"}
                </button>
              </div>
              {gen && (
                <div className="mt-2.5 space-y-2">
                  <pre className="max-h-44 overflow-auto rounded-xl border border-black/10 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-ink">
                    {gen.code}
                  </pre>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyDiagramCode(it.id, gen.code)}
                      className="rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-bold text-deep"
                    >
                      {gen.copied ? "Đã chép mã ✓" : "Chép mã Mermaid"}
                    </button>
                    <a
                      href={gen.editorUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full bg-deep px-3 py-1 text-xs font-bold text-white"
                    >
                      Mở trong mermaid.duyvo.win ↗
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => decide(it, "reject")} className="rounded-full border py-3 font-bold">Bỏ</button>
              <button onClick={() => decide(it, "approve")} className="rounded-full bg-deep py-3 font-bold text-white">Duyệt và đăng</button>
            </div>
          </article>
        );
      })}
    </main>
  );
}
