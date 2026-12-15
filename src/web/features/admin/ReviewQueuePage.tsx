import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { TOPICS, type EvidenceLevel, type Topic } from "@shared/contracts";
import { buildMermaidEditorUrl, type AdminGenerateDiagramResponse } from "@shared/mermaidRpc";
import { useAdminSession } from "../../shared/hooks/useAdminSession";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { LEVELS } from "../library/LibraryPage";

type QueueTab = "pending" | "approved" | "rejected" | "history";

interface QueueItem {
  id: number;
  source: "pubmed" | "manual";
  externalId: string;
  topic: Topic;
  kind: string;
  level: EvidenceLevel;
  title: string;
  authors: string;
  venue: string;
  year: number;
  url: string;
  summaryVi: string;
  updateParagraphVi: string;
  relatedArticleSlug: string | null;
  status: "pending" | "approved" | "rejected";
  flags: string[];
  createdAt: string;
  decidedAt?: string | null;
}

interface QueueStats {
  pending: number;
  approved: number;
  rejected: number;
  flaggedPending: number;
  totalRefs: number;
  articleUpdatesCount: number;
  byTopicPending: Record<string, number>;
}

interface ArticleOption {
  slug: string;
  title: string;
  topic: Topic;
}

interface AuditLogEntry {
  id: number;
  actor: string;
  action: string;
  target: string;
  detail: string;
  at: string;
}

interface QueueMeta {
  stats: QueueStats;
  articles: ArticleOption[];
  history: AuditLogEntry[];
}

const PROVIDER_LABELS: Record<string, string> = {
  mermaid_svc: "MERMAID_SVC",
  gemini: "Gemini AI",
  workers_ai: "Workers AI",
  local_template: "Mẫu cấu trúc",
};

const ACTION_LABELS: Record<string, { label: string; cls: string }> = {
  approve: { label: "Đã duyệt", cls: "bg-panel text-leaf" },
  reject: { label: "Đã bỏ", cls: "bg-[#fff1ec] text-[#a23b1c]" },
  restore: { label: "Khôi phục", cls: "bg-[#eef4ff] text-[#1d4ed8]" },
};

function fmtDateTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Trung tâm biên tập & duyệt nghiên cứu (/admin/hang-cho): quét PubMed, nhập thủ công, rà tuân thủ AI, duyệt hàng loạt và nhật ký kiểm duyệt. */
export function ReviewQueuePage() {
  const { googleOAuthConfigured, oauthError, checking, setToken, authHeaders, signedIn, refreshSession } = useAdminSession();

  const [tab, setTab] = useState<QueueTab>("pending");
  const [topicFilter, setTopicFilter] = useState<Topic | "all">("all");
  const [levelFilter, setLevelFilter] = useState<EvidenceLevel | "all">("all");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [search, setSearch] = useState("");

  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [meta, setMeta] = useState<QueueMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone?: "ok" | "err" } | null>(null);

  // Quét PubMed theo chủ đề & khoảng thời gian
  const [scanOpen, setScanOpen] = useState(false);
  const [scanTopic, setScanTopic] = useState<Topic | "all">("all");
  const [scanDays, setScanDays] = useState(60);
  const [scanning, setScanning] = useState(false);

  // Thêm nghiên cứu thủ công / theo PMID
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMode, setManualMode] = useState<"pubmed" | "custom">("pubmed");
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [pmidInput, setPmidInput] = useState("");
  const [manualTopic, setManualTopic] = useState<Topic>("tao");
  const [manualSlug, setManualSlug] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [customAuthors, setCustomAuthors] = useState("");
  const [customVenue, setCustomVenue] = useState("");
  const [customYear, setCustomYear] = useState(new Date().getFullYear());
  const [customUrl, setCustomUrl] = useState("");
  const [customKind, setCustomKind] = useState("Phân tích gộp");
  const [customLevel, setCustomLevel] = useState<EvidenceLevel>("trung-binh");
  const [customSummary, setCustomSummary] = useState("");
  const [customParagraph, setCustomParagraph] = useState("");

  // Thao tác trên từng mục & hàng loạt
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rewritingId, setRewritingId] = useState<number | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<number, string>>({});
  const [rewriteHintMap, setRewriteHintMap] = useState<Record<number, string>>({});
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [generatedMap, setGeneratedMap] = useState<
    Record<number, { code: string; editorUrl: string; provider?: string; copied?: boolean }>
  >({});

  const call = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const r = await fetch(`/api/admin/updates${path}`, {
        credentials: "include",
        ...init,
        headers: { ...authHeaders, "Content-Type": "application/json", ...init?.headers },
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        throw new Error((j as { error?: { message?: string } }).error?.message ?? `Lỗi ${r.status}`);
      }
      return j as T;
    },
    [authHeaders.Authorization],
  );

  const loadMeta = useCallback(async () => {
    try {
      const m = await call<QueueMeta>("/meta");
      setMeta(m);
    } catch {
      /* bỏ qua nếu chưa đăng nhập */
    }
  }, [call]);

  const loadQueue = useCallback(async () => {
    if (tab === "history") {
      await loadMeta();
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({ status: tab });
      if (topicFilter !== "all") params.set("topic", topicFilter);
      if (levelFilter !== "all") params.set("level", levelFilter);
      if (tab === "pending" && flaggedOnly) params.set("flagged", "1");
      if (search.trim()) params.set("q", search.trim());
      const [list] = await Promise.all([call<QueueItem[]>(`/queue?${params.toString()}`), loadMeta()]);
      setItems(list);
      setSelectedIds([]);
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
    } finally {
      setLoading(false);
    }
  }, [call, loadMeta, tab, topicFilter, levelFilter, flaggedOnly, search]);

  useEffect(() => {
    if (signedIn) {
      void loadQueue();
    }
  }, [signedIn, loadQueue]);

  const selectableIds = useMemo(() => (tab === "pending" && items ? items.map((x) => x.id) : []), [tab, items]);

  if (checking) return <p className="p-6 text-soft">Đang kiểm tra đăng nhập…</p>;

  if (!signedIn || (msg?.text.includes("quản trị") && !items)) {
    return (
      <form
        className="mx-auto max-w-sm p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const t = new FormData(e.currentTarget).get("t") as string;
          setMsg(null);
          setToken(t);
        }}
      >
        <h1 className="text-2xl font-extrabold text-deep">Hàng chờ duyệt nghiên cứu</h1>
        <GoogleSignInButton
          configured={googleOAuthConfigured}
          initialError={oauthError}
          onSuccess={async () => {
            setMsg(null);
            return refreshSession();
          }}
        />
        <input
          name="t"
          type="password"
          autoComplete="current-password"
          placeholder="Mã quản trị dự phòng"
          className="mt-4 w-full rounded-2xl border px-4 py-3"
        />
        <button className="mt-3 w-full rounded-full bg-deep py-3 font-bold text-white">Vào</button>
        {msg && <p className="mt-3 text-sm text-red-700">{msg.text}</p>}
      </form>
    );
  }

  const edit = (id: number, patch: Partial<QueueItem>) =>
    setItems((xs) => xs?.map((x) => (x.id === id ? { ...x, ...patch } : x)) ?? null);

  const toggleSelect = (id: number) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleSelectAll = () => {
    if (selectedIds.length === selectableIds.length) setSelectedIds([]);
    else setSelectedIds(selectableIds);
  };

  const runPubmedScan = async () => {
    setScanning(true);
    setMsg(null);
    try {
      const res = await call<{ found: number; queued: number; flagged: number; aiCalls: number; errors: string[] }>("/run", {
        method: "POST",
        body: JSON.stringify({ topic: scanTopic, days: scanDays, perQuery: 5, maxAiCalls: 10 }),
      });
      const errNote = res.errors.length ? ` · ${res.errors.length} mục AI lỗi` : "";
      setMsg({
        text: `Quét PubMed xong: tìm thấy ${res.found} bài, thêm mới ${res.queued} bản nháp (${res.flagged} mục cần rà tuân thủ)${errNote}.`,
        tone: "ok",
      });
      setTab("pending");
      await loadQueue();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
    } finally {
      setScanning(false);
    }
  };

  const submitManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualSubmitting(true);
    setMsg(null);
    try {
      if (manualMode === "pubmed") {
        const res = await call<{ ok: boolean; usedAi: boolean; item: QueueItem | null }>("/queue/manual", {
          method: "POST",
          body: JSON.stringify({
            mode: "pubmed",
            pmidOrUrl: pmidInput,
            topic: manualTopic,
            relatedArticleSlug: manualSlug || null,
          }),
        });
        setMsg({
          text: res.usedAi
            ? "Đã lấy bài từ PubMed và nhờ AI soạn bản nháp tiếng Việt vào hàng chờ."
            : "Đã lấy bài từ PubMed (tạo bản nháp khung để bạn biên tập trước khi duyệt).",
          tone: "ok",
        });
        setPmidInput("");
      } else {
        await call("/queue/manual", {
          method: "POST",
          body: JSON.stringify({
            mode: "custom",
            title: customTitle,
            authors: customAuthors || "Nhóm tác giả",
            venue: customVenue,
            year: Number(customYear),
            url: customUrl,
            topic: manualTopic,
            kind: customKind,
            level: customLevel,
            summaryVi: customSummary,
            updateParagraphVi: customParagraph,
            relatedArticleSlug: manualSlug || null,
          }),
        });
        setMsg({ text: "Đã thêm nghiên cứu thủ công vào hàng chờ duyệt.", tone: "ok" });
        setCustomTitle("");
        setCustomAuthors("");
        setCustomVenue("");
        setCustomUrl("");
        setCustomSummary("");
        setCustomParagraph("");
      }
      setManualOpen(false);
      setTab("pending");
      await loadQueue();
    } catch (err) {
      setMsg({ text: (err as Error).message, tone: "err" });
    } finally {
      setManualSubmitting(false);
    }
  };

  const saveDraft = async (it: QueueItem) => {
    setBusyId(it.id);
    setMsg(null);
    try {
      const res = await call<{ ok: boolean; item: QueueItem; compliance: { ok: boolean; reasons: string[] } }>(
        `/queue/${it.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            summaryVi: it.summaryVi,
            updateParagraphVi: it.updateParagraphVi,
            relatedArticleSlug: it.relatedArticleSlug,
            topic: it.topic,
            level: it.level,
            kind: it.kind,
          }),
        },
      );
      edit(it.id, res.item);
      setMsg({
        text: res.compliance.ok
          ? "Đã lưu nháp — văn bản đạt kiểm tra tuân thủ."
          : `Đã lưu nháp — còn ${res.compliance.reasons.length} lưu ý tuân thủ cần chỉnh.`,
        tone: res.compliance.ok ? "ok" : "err",
      });
      void loadMeta();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
    } finally {
      setBusyId(null);
    }
  };

  const rewriteCompliance = async (it: QueueItem) => {
    setRewritingId(it.id);
    setMsg(null);
    try {
      const res = await call<{
        ok: boolean;
        usedAi: boolean;
        item: QueueItem;
        compliance: { ok: boolean; reasons: string[] };
      }>(`/queue/${it.id}/rewrite`, {
        method: "POST",
        body: JSON.stringify({
          summaryVi: it.summaryVi,
          updateParagraphVi: it.updateParagraphVi,
          instruction: rewriteHintMap[it.id] || undefined,
        }),
      });
      edit(it.id, res.item);
      setRewriteHintMap((m) => ({ ...m, [it.id]: "" }));
      setMsg({
        text: res.compliance.ok
          ? res.usedAi
            ? "AI đã viết lại trung tính khoa học và đạt kiểm tra tuân thủ."
            : "Bộ lọc ngôn ngữ đã trung tính hoá các cụm từ vi phạm và đạt kiểm tra tuân thủ."
          : "Đã viết lại bản nháp — vui lòng kiểm tra lại các lưu ý tuân thủ còn lại.",
        tone: res.compliance.ok ? "ok" : "err",
      });
      void loadMeta();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
    } finally {
      setRewritingId(null);
    }
  };

  const decide = async (it: QueueItem, action: "approve" | "reject") => {
    setBusyId(it.id);
    setMsg(null);
    try {
      await call(`/queue/${it.id}`, {
        method: "POST",
        body: JSON.stringify({
          action,
          summaryVi: it.summaryVi,
          updateParagraphVi: it.updateParagraphVi,
          relatedArticleSlug: it.relatedArticleSlug,
          topic: it.topic,
          level: it.level,
          kind: it.kind,
          reason: rejectReasonMap[it.id] ?? "",
        }),
      });
      setItems((xs) => xs?.filter((x) => x.id !== it.id) ?? null);
      setSelectedIds((prev) => prev.filter((x) => x !== it.id));
      setMsg({
        text: action === "approve" ? "Đã duyệt và đăng lên Thư viện + bài viết liên quan." : "Đã bỏ mục khỏi hàng chờ.",
        tone: "ok",
      });
      void loadMeta();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
    } finally {
      setBusyId(null);
    }
  };

  const restoreItem = async (id: number) => {
    setBusyId(id);
    setMsg(null);
    try {
      await call(`/queue/${id}/restore`, { method: "POST" });
      setItems((xs) => xs?.filter((x) => x.id !== id) ?? null);
      setMsg({ text: "Đã khôi phục nghiên cứu về hàng chờ duyệt.", tone: "ok" });
      void loadMeta();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
    } finally {
      setBusyId(null);
    }
  };

  const runBatch = async (action: "approve" | "reject") => {
    if (!selectedIds.length) return;
    setBatchBusy(true);
    setMsg(null);
    try {
      const res = await call<{ processed: number[]; skipped: { id: number; reason: string }[] }>("/queue/batch", {
        method: "POST",
        body: JSON.stringify({ ids: selectedIds, action }),
      });
      const skipNote = res.skipped.length ? ` · bỏ qua ${res.skipped.length} mục chưa đạt tuân thủ` : "";
      setMsg({
        text:
          action === "approve"
            ? `Đã duyệt hàng loạt ${res.processed.length} mục${skipNote}.`
            : `Đã bỏ hàng loạt ${res.processed.length} mục.`,
        tone: res.processed.length > 0 ? "ok" : "err",
      });
      await loadQueue();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
    } finally {
      setBatchBusy(false);
    }
  };

  const generateStudyDiagram = async (it: QueueItem) => {
    setGeneratingId(it.id);
    setMsg(null);
    try {
      const sourceText = [
        `Tóm tắt nghiên cứu khoa học bằng sơ đồ ngắn gọn tiếng Việt (không tuyên bố chữa bệnh):`,
        `Tiêu đề: ${it.title} (${it.year}, ${it.venue})`,
        `Mức bằng chứng: ${LEVELS[it.level][0]}`,
        `Tóm tắt: ${it.summaryVi}`,
        it.updateParagraphVi ? `Ghi chú bổ sung: ${it.updateParagraphVi}` : "",
      ]
        .filter(Boolean)
        .join("\n");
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
      const j = (await r.json().catch(() => ({}))) as Partial<AdminGenerateDiagramResponse> & {
        error?: { message?: string };
      };
      if (!r.ok || !j.code) {
        throw new Error(j.error?.message ?? `Không thể tạo sơ đồ (${r.status})`);
      }
      setGeneratedMap((m) => ({
        ...m,
        [it.id]: {
          code: j.code!,
          editorUrl: j.editorUrl || buildMermaidEditorUrl(j.code!),
          provider: j.provider,
        },
      }));
      setMsg({
        text: "Đã tạo sơ đồ tóm tắt — bạn có thể mở trực tiếp trong mermaid.duyvo.win để lưu vào dự án bo3dinhduong.",
        tone: "ok",
      });
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: "err" });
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
      /* bỏ qua nếu trình duyệt chặn clipboard */
    }
  };

  const stats = meta?.stats;
  const articles = meta?.articles ?? [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 pb-20">
      {/* Đầu trang điều hướng */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-leaf">Biên tập khoa học · Bộ 3 dinh dưỡng xanh</p>
          <h1 className="mt-0.5 text-2xl font-extrabold text-deep">Hàng chờ duyệt nghiên cứu</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-leaf/30 bg-panel px-3 py-1.5 text-sm font-semibold text-leaf transition hover:bg-leaf/15"
          >
            <span>Xem trang</span>
            <span aria-hidden="true">↗</span>
          </a>
          <Link to="/admin" className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-sm font-semibold text-deep">
            Bài &amp; Video
          </Link>
          <button
            type="button"
            onClick={() => {
              setManualOpen((v) => !v);
              setScanOpen(false);
            }}
            className="rounded-full border border-deep/25 bg-white px-3.5 py-1.5 text-sm font-bold text-deep hover:bg-panel"
          >
            + Thêm nghiên cứu
          </button>
          <button
            type="button"
            onClick={() => {
              setScanOpen((v) => !v);
              setManualOpen(false);
            }}
            className="rounded-full bg-deep px-4 py-1.5 text-sm font-bold text-white transition hover:brightness-110"
          >
            Quét PubMed mới
          </button>
        </div>
      </div>

      {/* Chỉ số tổng quan */}
      {stats && (
        <section className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-2xl border border-black/10 bg-white p-3.5">
            <p className="text-xs text-soft">Chờ duyệt</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-deep">{stats.pending}</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-3.5">
            <p className="text-xs text-soft">Cần rà tuân thủ</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums ${stats.flaggedPending > 0 ? "text-[#b45a0c]" : "text-leaf"}`}>
              {stats.flaggedPending}
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-3.5">
            <p className="text-xs text-soft">Đã duyệt</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-leaf">{stats.approved}</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-3.5">
            <p className="text-xs text-soft">Đã bỏ</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-soft">{stats.rejected}</p>
          </div>
          <div className="col-span-2 rounded-2xl border border-black/10 bg-panel/60 p-3.5 sm:col-span-1">
            <p className="text-xs text-soft">Thư viện / Cập nhật</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-deep">
              {stats.totalRefs} <span className="text-xs font-semibold text-soft">/ {stats.articleUpdatesCount}</span>
            </p>
          </div>
        </section>
      )}

      {/* Bảng điều khiển Quét PubMed */}
      {scanOpen && (
        <section className="mt-4 rounded-2xl border border-leaf/30 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-deep">Quét nghiên cứu mới từ PubMed (NCBI)</h2>
              <p className="text-xs text-soft">
                Tự động lọc Phân tích gộp, Tổng quan hệ thống &amp; RCT trên người, soạn bản nháp tiếng Việt đưa vào hàng chờ.
              </p>
            </div>
            <button type="button" onClick={() => setScanOpen(false)} className="text-xs font-bold text-soft hover:text-deep">
              Đóng ✕
            </button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label className="text-xs font-bold text-deep">
              Chủ đề cần quét
              <select
                value={scanTopic}
                onChange={(e) => setScanTopic(e.target.value as Topic | "all")}
                className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal"
              >
                <option value="all">Tất cả 3 nhóm (Tảo · Cỏ lúa mì · Organic Greens)</option>
                <option value="tao">Chỉ Tảo Spirulina &amp; Chlorella</option>
                <option value="co">Chỉ Cỏ lúa mì non</option>
                <option value="greens">Chỉ Organic Greens / Lợi khuẩn</option>
              </select>
            </label>
            <label className="text-xs font-bold text-deep">
              Khoảng thời gian công bố
              <select
                value={scanDays}
                onChange={(e) => setScanDays(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal"
              >
                <option value={30}>30 ngày gần nhất</option>
                <option value={60}>60 ngày gần nhất</option>
                <option value={90}>90 ngày gần nhất</option>
                <option value={180}>6 tháng gần nhất</option>
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="button"
                disabled={scanning}
                onClick={() => void runPubmedScan()}
                className="w-full rounded-xl bg-deep px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {scanning ? "Đang quét PubMed…" : "Bắt đầu quét"}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Bảng thêm nghiên cứu thủ công / nhập PMID */}
      {manualOpen && (
        <form onSubmit={(e) => void submitManual(e)} className="mt-4 space-y-3 rounded-2xl border border-deep/20 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-paper p-0.5 text-xs ring-1 ring-black/10">
              <button
                type="button"
                onClick={() => setManualMode("pubmed")}
                className={`rounded-md px-3 py-1.5 font-bold ${manualMode === "pubmed" ? "bg-deep text-white" : "text-soft"}`}
              >
                Nhập bằng PMID / Link PubMed
              </button>
              <button
                type="button"
                onClick={() => setManualMode("custom")}
                className={`rounded-md px-3 py-1.5 font-bold ${manualMode === "custom" ? "bg-deep text-white" : "text-soft"}`}
              >
                Nhập tài liệu thủ công
              </button>
            </div>
            <button type="button" onClick={() => setManualOpen(false)} className="text-xs font-bold text-soft hover:text-deep">
              Đóng ✕
            </button>
          </div>

          {manualMode === "pubmed" ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-bold text-deep sm:col-span-3">
                Mã PMID hoặc đường dẫn PubMed
                <input
                  required
                  value={pmidInput}
                  onChange={(e) => setPmidInput(e.target.value)}
                  placeholder="Ví dụ: 40953712 hoặc https://pubmed.ncbi.nlm.nih.gov/40953712/"
                  className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="text-xs font-bold text-deep">
                Chủ đề
                <select
                  value={manualTopic}
                  onChange={(e) => setManualTopic(e.target.value as Topic)}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal"
                >
                  {(Object.entries(TOPICS) as [Topic, string][]).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-deep sm:col-span-2">
                Gắn vào bài viết (tuỳ chọn)
                <select
                  value={manualSlug}
                  onChange={(e) => setManualSlug(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal"
                >
                  <option value="">Để AI tự đề xuất hoặc không chèn</option>
                  {articles.map((a) => (
                    <option key={a.slug} value={a.slug}>{a.title}</option>
                  ))}
                </select>
              </label>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold text-deep sm:col-span-2">
                Tiêu đề nghiên cứu / tài liệu
                <input required value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-deep">
                Tác giả
                <input value={customAuthors} onChange={(e) => setCustomAuthors(e.target.value)} placeholder="Vd: Nguyen A và cs." className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-deep">
                Tạp chí / Tổ chức công bố
                <input required value={customVenue} onChange={(e) => setCustomVenue(e.target.value)} placeholder="Vd: Nutrients, EFSA, WHO..." className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-deep">
                Năm công bố
                <input type="number" required min={1950} max={2100} value={customYear} onChange={(e) => setCustomYear(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-deep">
                Đường dẫn nguồn (URL)
                <input type="url" required value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-deep">
                Chủ đề
                <select value={manualTopic} onChange={(e) => setManualTopic(e.target.value as Topic)} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal">
                  {(Object.entries(TOPICS) as [Topic, string][]).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-bold text-deep">
                  Mức bằng chứng
                  <select value={customLevel} onChange={(e) => setCustomLevel(e.target.value as EvidenceLevel)} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-sm font-normal">
                    {(Object.entries(LEVELS) as [EvidenceLevel, [string, string]][]).map(([k, [lbl]]) => (
                      <option key={k} value={k}>{lbl}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-deep">
                  Loại tài liệu
                  <input value={customKind} onChange={(e) => setCustomKind(e.target.value)} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-sm font-normal" />
                </label>
              </div>
              <label className="text-xs font-bold text-deep sm:col-span-2">
                Bài viết liên quan (tuỳ chọn)
                <select value={manualSlug} onChange={(e) => setManualSlug(e.target.value)} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal">
                  <option value="">Chỉ đưa vào Thư viện (không chèn vào bài)</option>
                  {articles.map((a) => (
                    <option key={a.slug} value={a.slug}>{a.title}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-deep sm:col-span-2">
                Tóm tắt tiếng Việt cho Thư viện (20–600 ký tự)
                <textarea required minLength={20} rows={2} value={customSummary} onChange={(e) => setCustomSummary(e.target.value)} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-deep sm:col-span-2">
                Đoạn "Cập nhật mới" chèn vào bài (20–900 ký tự)
                <textarea required minLength={20} rows={3} value={customParagraph} onChange={(e) => setCustomParagraph(e.target.value)} className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-sm font-normal" />
              </label>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={manualSubmitting}
              className="rounded-xl bg-deep px-5 py-2 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {manualSubmitting ? "Đang xử lý…" : manualMode === "pubmed" ? "Lấy từ PubMed & đưa vào hàng chờ" : "Thêm vào hàng chờ"}
            </button>
          </div>
        </form>
      )}

      {/* Thông báo trạng thái */}
      {msg && (
        <div
          className={`mt-4 flex items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-sm ${
            msg.tone === "err"
              ? "border-[#d9822b]/40 bg-[#fff1ec] text-[#a23b1c]"
              : "border-leaf/25 bg-panel text-deep"
          }`}
        >
          <span>{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)} className="shrink-0 text-xs font-bold opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* Thanh chuyển tab trạng thái */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3">
        <div className="inline-flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-black/10">
          {(
            [
              ["pending", `Chờ duyệt (${stats?.pending ?? 0})`],
              ["approved", `Đã duyệt (${stats?.approved ?? 0})`],
              ["rejected", `Đã bỏ (${stats?.rejected ?? 0})`],
              ["history", "Nhật ký duyệt"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === k ? "bg-deep text-white" : "text-soft hover:text-deep"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadQueue()}
          disabled={loading}
          className="rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-soft hover:text-deep disabled:opacity-50"
        >
          {loading ? "Đang tải…" : "Làm mới"}
        </button>
      </div>

      {/* Bộ lọc cho danh sách hàng chờ */}
      {tab !== "history" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value as Topic | "all")}
            aria-label="Lọc theo chủ đề"
            className="rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-deep"
          >
            <option value="all">Mọi chủ đề</option>
            {(Object.entries(TOPICS) as [Topic, string][]).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as EvidenceLevel | "all")}
            aria-label="Lọc theo mức bằng chứng"
            className="rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-deep"
          >
            <option value="all">Mọi mức bằng chứng</option>
            {(Object.entries(LEVELS) as [EvidenceLevel, [string, string]][]).map(([k, [lbl]]) => (
              <option key={k} value={k}>{lbl}</option>
            ))}
          </select>
          {tab === "pending" && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-deep">
              <input
                type="checkbox"
                checked={flaggedOnly}
                onChange={(e) => setFlaggedOnly(e.target.checked)}
                className="accent-deep"
              />
              <span>Chỉ hiện mục có cảnh báo tuân thủ</span>
            </label>
          )}
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tiêu đề, tác giả, PMID…"
            className="ml-auto w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs sm:w-60"
          />
        </div>
      )}

      {/* Thanh thao tác hàng loạt cho tab Chờ duyệt */}
      {tab === "pending" && items && items.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/10 bg-paper px-3.5 py-2.5 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-deep">
            <input
              type="checkbox"
              checked={selectedIds.length > 0 && selectedIds.length === selectableIds.length}
              onChange={toggleSelectAll}
              className="accent-deep"
            />
            <span>
              {selectedIds.length > 0 ? `Đang chọn ${selectedIds.length}/${items.length} mục` : "Chọn nhiều mục để xử lý nhanh"}
            </span>
          </label>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void runBatch("reject")}
                className="rounded-lg border border-black/15 bg-white px-3 py-1.5 font-bold text-deep disabled:opacity-50"
              >
                Bỏ ({selectedIds.length})
              </button>
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void runBatch("approve")}
                className="rounded-lg bg-deep px-3.5 py-1.5 font-bold text-white disabled:opacity-50"
              >
                {batchBusy ? "Đang xử lý…" : `Duyệt hàng loạt (${selectedIds.length})`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Nội dung chính: Tab Nhật ký duyệt */}
      {tab === "history" ? (
        <section className="mt-4 overflow-hidden rounded-2xl border border-black/10 bg-white">
          {!meta?.history.length ? (
            <p className="p-6 text-sm text-soft">Chưa có nhật ký kiểm duyệt nào.</p>
          ) : (
            <ul className="divide-y divide-black/8">
              {meta.history.map((h) => {
                const badge = ACTION_LABELS[h.action] ?? { label: h.action, cls: "bg-paper text-deep" };
                return (
                  <li key={h.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`rounded-md px-2 py-0.5 font-bold ${badge.cls}`}>{badge.label}</span>
                        <span className="font-semibold text-deep">{h.actor}</span>
                        <span className="font-mono text-soft">{h.target}</span>
                      </div>
                      {h.detail && <p className="mt-1 text-xs text-soft">{h.detail}</p>}
                    </div>
                    <time className="shrink-0 text-xs tabular-nums text-soft">{fmtDateTime(h.at)}</time>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : loading && !items ? (
        <p className="mt-6 text-sm text-soft">Đang tải danh sách nghiên cứu…</p>
      ) : items?.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-black/15 bg-white p-8 text-center">
          <p className="text-base font-bold text-deep">
            {tab === "pending"
              ? "Không có nghiên cứu nào đang chờ duyệt."
              : tab === "approved"
                ? "Chưa có nghiên cứu nào trong mục Đã duyệt."
                : "Chưa có nghiên cứu nào trong mục Đã bỏ."}
          </p>
          {tab === "pending" && (
            <p className="mt-1.5 text-sm text-soft">
              Bạn có thể bấm <b>Quét PubMed mới</b> hoặc <b>+ Thêm nghiên cứu</b> bằng mã PMID để tạo bản nháp mới.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {items?.map((it) => {
            const gen = generatedMap[it.id];
            const isPending = it.status === "pending";
            const isBusy = busyId === it.id;
            return (
              <article key={it.id} className="rounded-3xl border border-black/10 bg-white p-4 shadow-xs sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {isPending && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(it.id)}
                        onChange={() => toggleSelect(it.id)}
                        aria-label={`Chọn ${it.title}`}
                        className="mr-1 h-4 w-4 accent-deep"
                      />
                    )}
                    <span className="rounded-full px-2.5 py-0.5 font-semibold text-white" style={{ background: LEVELS[it.level][1] }}>
                      {LEVELS[it.level][0]}
                    </span>
                    <span className="rounded-full bg-panel px-2.5 py-0.5 font-semibold text-deep">
                      {TOPICS[it.topic] ?? it.topic}
                    </span>
                    <span className="rounded-full bg-paper px-2.5 py-0.5 text-soft">{it.kind}</span>
                    <span className="rounded-full bg-paper px-2.5 py-0.5 tabular-nums text-soft">{it.year}</span>
                    <span className="font-mono text-[11px] text-soft">
                      {it.source === "pubmed" ? `PMID ${it.externalId}` : "Nhập thủ công"}
                    </span>
                  </div>
                  <span className="text-[11px] tabular-nums text-soft">
                    {it.decidedAt ? `Xử lý: ${fmtDateTime(it.decidedAt)}` : `Tạo: ${fmtDateTime(it.createdAt)}`}
                  </span>
                </div>

                <a
                  href={it.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 block text-base font-extrabold leading-snug text-deep underline decoration-deep/30 underline-offset-4 hover:text-leaf"
                >
                  {it.title}
                </a>
                <p className="mt-1 text-xs text-soft">
                  {it.authors} · <b className="font-semibold text-ink">{it.venue}</b>
                </p>

                {it.flags.length > 0 && (
                  <div className="mt-3 rounded-2xl border border-[#d9822b]/35 bg-[#fff1ec] p-3 text-xs text-[#a23b1c]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-extrabold">Cảnh báo tuân thủ ({it.flags.length})</p>
                      {isPending && (
                        <button
                          type="button"
                          disabled={rewritingId === it.id}
                          onClick={() => void rewriteCompliance(it)}
                          className="rounded-full bg-[#a23b1c] px-3 py-1 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                        >
                          {rewritingId === it.id ? "Đang viết lại…" : "AI viết lại chuẩn tuân thủ"}
                        </button>
                      )}
                    </div>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                      {it.flags.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Phân loại & chọn bài viết liên quan */}
                {isPending ? (
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    <label className="text-xs font-bold text-deep">
                      Chủ đề
                      <select
                        value={it.topic}
                        onChange={(e) => edit(it.id, { topic: e.target.value as Topic })}
                        className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-xs font-normal"
                      >
                        {(Object.entries(TOPICS) as [Topic, string][]).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-bold text-deep">
                      Mức bằng chứng
                      <select
                        value={it.level}
                        onChange={(e) => edit(it.id, { level: e.target.value as EvidenceLevel })}
                        className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-xs font-normal"
                      >
                        {(Object.entries(LEVELS) as [EvidenceLevel, [string, string]][]).map(([k, [lbl]]) => (
                          <option key={k} value={k}>{lbl}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-bold text-deep">
                      Bài viết chèn "Cập nhật mới"
                      <select
                        value={it.relatedArticleSlug ?? ""}
                        onChange={(e) => edit(it.id, { relatedArticleSlug: e.target.value || null })}
                        className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-xs font-normal"
                      >
                        <option value="">Chỉ thêm vào Thư viện</option>
                        {articles.map((a) => (
                          <option key={a.slug} value={a.slug}>{a.title}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : (
                  it.relatedArticleSlug && (
                    <p className="mt-2 text-xs text-soft">
                      Gắn với bài viết: <code className="rounded bg-paper px-1.5 py-0.5 text-deep">/bai-viet/{it.relatedArticleSlug}</code>
                    </p>
                  )
                )}

                <label className="mt-3 block text-xs font-bold text-deep">
                  Tóm tắt cho Thư viện
                  <textarea
                    readOnly={!isPending}
                    value={it.summaryVi}
                    onChange={(e) => edit(it.id, { summaryVi: e.target.value })}
                    rows={3}
                    className={`mt-1 w-full rounded-xl border border-black/15 p-2.5 text-[14px] font-normal leading-relaxed ${
                      isPending ? "bg-white" : "bg-paper text-soft"
                    }`}
                  />
                </label>

                <label className="mt-2.5 block text-xs font-bold text-deep">
                  Đoạn &quot;Cập nhật mới&quot; chèn vào bài
                  <textarea
                    readOnly={!isPending}
                    value={it.updateParagraphVi}
                    onChange={(e) => edit(it.id, { updateParagraphVi: e.target.value })}
                    rows={3}
                    className={`mt-1 w-full rounded-xl border border-black/15 p-2.5 text-[14px] font-normal leading-relaxed ${
                      isPending ? "bg-white" : "bg-paper text-soft"
                    }`}
                  />
                </label>

                {/* Tinh chỉnh văn phong bằng AI + Sơ đồ tóm tắt Mermaid */}
                {isPending && (
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-2xl border border-black/10 bg-paper p-3">
                      <p className="text-xs font-bold text-deep">Hỗ trợ biên tập AI</p>
                      <div className="mt-2 flex gap-1.5">
                        <input
                          type="text"
                          value={rewriteHintMap[it.id] ?? ""}
                          onChange={(e) => setRewriteHintMap((m) => ({ ...m, [it.id]: e.target.value }))}
                          placeholder="Gợi ý (vd: viết gọn 2 câu, nêu rõ cỡ mẫu)…"
                          className="min-w-0 flex-1 rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={rewritingId === it.id}
                          onClick={() => void rewriteCompliance(it)}
                          className="shrink-0 rounded-lg border border-deep/25 bg-white px-2.5 py-1.5 text-xs font-bold text-deep hover:bg-panel disabled:opacity-50"
                        >
                          {rewritingId === it.id ? "Đang viết…" : "AI viết lại"}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-paper p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-deep">Sơ đồ tóm tắt (Mermaid)</span>
                        <button
                          type="button"
                          disabled={generatingId === it.id}
                          onClick={() => void generateStudyDiagram(it)}
                          className="rounded-full border border-leaf/40 bg-white px-3 py-1 text-xs font-bold text-leaf hover:bg-panel disabled:opacity-50"
                        >
                          {generatingId === it.id ? "Đang tạo…" : gen ? "Tạo lại" : "Tạo sơ đồ AI"}
                        </button>
                      </div>
                      {!gen && (
                        <p className="mt-1.5 text-[11px] text-soft">
                          Chuyển kết quả nghiên cứu thành sơ đồ tiếng Việt để mở ngay trên mermaid.duyvo.win.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {gen && (
                  <div className="mt-3 space-y-2 rounded-2xl border border-leaf/25 bg-panel/45 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-deep">
                        Mã sơ đồ nghiên cứu
                        {gen.provider && (
                          <span className="ml-2 font-semibold text-leaf">
                            · {PROVIDER_LABELS[gen.provider] ?? gen.provider}
                          </span>
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void copyDiagramCode(it.id, gen.code)}
                          className="rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-bold text-deep"
                        >
                          {gen.copied ? "Đã chép mã ✓" : "Chép mã"}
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
                    <pre className="max-h-44 overflow-auto rounded-xl border border-black/10 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-ink">
                      {gen.code}
                    </pre>
                  </div>
                )}

                {/* Thanh hành động cuối thẻ */}
                {isPending ? (
                  <div className="mt-4 flex flex-col gap-2 border-t border-black/8 pt-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={rejectReasonMap[it.id] ?? ""}
                      onChange={(e) => setRejectReasonMap((m) => ({ ...m, [it.id]: e.target.value }))}
                      placeholder="Lý do bỏ (tuỳ chọn)…"
                      className="flex-1 rounded-xl border border-black/15 bg-paper px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void saveDraft(it)}
                        className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-deep hover:bg-paper disabled:opacity-50"
                      >
                        Lưu nháp
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void decide(it, "reject")}
                        className="rounded-full border border-[#d9822b]/40 bg-[#fff1ec] px-4 py-2 text-xs font-bold text-[#a23b1c] disabled:opacity-50"
                      >
                        Bỏ
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void decide(it, "approve")}
                        className="rounded-full bg-deep px-5 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                      >
                        {isBusy ? "Đang xử lý…" : "Duyệt và đăng"}
                      </button>
                    </div>
                  </div>
                ) : it.status === "rejected" ? (
                  <div className="mt-3 flex justify-end border-t border-black/8 pt-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void restoreItem(it.id)}
                      className="rounded-full border border-deep/25 bg-white px-4 py-1.5 text-xs font-bold text-deep hover:bg-panel disabled:opacity-50"
                    >
                      Khôi phục về chờ duyệt
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
