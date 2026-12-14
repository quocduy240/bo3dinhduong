import { RichEditor, ensureHeadingIds, shrinkImage } from "./editor/RichEditor";
import { useAdminSession } from "../../shared/hooks/useAdminSession";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  TOPICS,
  type AdminArticleDto,
  type AdminHealthSummaryDto,
  type AdminVideoDto,
  type AdminVideoPatch,
  type ArticleStatus,
  type Topic,
  type VideoStatus,
} from "@shared/contracts";
import type {
  AdminDiagramDto,
  AdminDiagramsResponse,
  AdminGenerateDiagramResponse,
} from "@shared/mermaidRpc";
import { expandDiagramShortcodes } from "@shared/diagramShortcode";
import { normalizeVi, slugify } from "@shared/text";
import { ProductConsultBlock } from "../../shared/ui/ProductConsultBlock";
import { useArticleEnhancer } from "../../shared/hooks/useArticleEnhancer";
import { DuyVoPanel } from "./DuyVoPanel";
import { DiagramPickerPanel, type GenerateDiagramParams } from "./DiagramPickerPanel";
import { ArticleAuditPanel } from "./ArticleAuditPanel";
import { InsightsPanel, type AdminInsightsSnapshot } from "./InsightsPanel";
import { auditArticleDraft } from "@shared/articleAudit";
import type { PublicDuyVoSettings } from "@shared/duyvo";
import { formatSeconds, sanitizePreviewHtml } from "@shared/sanitizePreviewHtml";

const TOPIC_ENTRIES = Object.entries(TOPICS) as [Topic, string][];

type Tab = "articles" | "videos" | "alerts" | "insights" | "duyvo";
type ArticleFilter = "all" | ArticleStatus;
type VideoFilter = "all" | VideoStatus;

interface ArticleForm {
  originalSlug: string | null;
  title: string;
  slug: string;
  slugManual: boolean;
  excerpt: string;
  topic: Topic;
  isPillar: boolean;
  healthSensitive: boolean;
  status: ArticleStatus;
  coverUrl: string;
  contentHtml: string;
}

const EMPTY_FORM: ArticleForm = {
  originalSlug: null,
  title: "",
  slug: "",
  slugManual: false,
  excerpt: "",
  topic: "tao",
  isPillar: false,
  healthSensitive: false,
  status: "draft",
  coverUrl: "/media/img/bo3-thuc-te.jpg",
  contentHtml: `<div class="sum"><b>Tóm tắt nhanh</b><p>Ý chính của bài viết trong 2–3 câu rõ ràng.</p></div>\n<h2 id="tong-quan">1. Tổng quan</h2>\n<p>Nội dung chi tiết dựa trên bằng chứng khoa học.</p>`,
};

const SNIPPETS: { label: string; html: string }[] = [
  { label: "+ Mục H2", html: `\n<h2 id="muc-moi">Tiêu đề mục mới</h2>\n<p></p>\n` },
  { label: "+ Tóm tắt", html: `\n<div class="sum"><b>Tóm tắt nhanh</b><p></p></div>\n` },
  { label: "+ Bằng chứng", html: `\n<div class="ev"><div class="lv">Mức bằng chứng: Trung bình</div><p></p></div>\n` },
  { label: "+ Lưu ý", html: `\n<div class="warn"><b>Lưu ý an toàn</b><p></p></div>\n` },
  { label: "+ Video YT", html: `\n<figure class="vid" data-yt="ID11KYTU000" data-start="0" data-title="Tiêu đề video"><figcaption>Chú thích video</figcaption></figure>\n` },
  { label: "+ Sơ đồ", html: `\n<p>[diagram slug="bo3-lich-uong-ngay" caption="Lịch dùng Bộ 3 dinh dưỡng xanh trong ngày"]</p>\n` },
];

const VIDEO_STATUS_LABEL: Record<VideoStatus, string> = {
  published: "Đang hiện",
  pending: "Chờ duyệt",
  hidden: "Đã ẩn",
};

function toForm(a: AdminArticleDto): ArticleForm {
  return {
    originalSlug: a.slug,
    title: a.title,
    slug: a.slug,
    slugManual: true,
    excerpt: a.excerpt,
    topic: a.topic,
    isPillar: a.isPillar,
    healthSensitive: a.healthSensitive,
    status: a.status,
    coverUrl: a.coverUrl ?? "",
    contentHtml: a.contentHtml,
  };
}

/** Trang quản trị tối ưu cho điện thoại: soạn/sửa bài viết (kèm xem trước) và quản lý video kênh Duy Vo. */
export function AdminPage() {
  const {
    email,
    googleOAuthConfigured,
    oauthError,
    checking,
    setToken,
    authHeaders,
    signedIn,
    refreshSession,
    signOut,
  } = useAdminSession();
  const [tab, setTab] = useState<Tab>("articles");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  // Bài viết
  const [articles, setArticles] = useState<AdminArticleDto[] | null>(null);
  const [articleFilter, setArticleFilter] = useState<ArticleFilter>("all");
  const [articleQuery, setArticleQuery] = useState("");
  const [editing, setEditing] = useState<ArticleForm | null>(null);
  const [editorMode, setEditorMode] = useState<"edit" | "preview">("edit");
  const [savingArticle, setSavingArticle] = useState(false);

  // Video
  const [videos, setVideos] = useState<AdminVideoDto[] | null>(null);
  const [videoDrafts, setVideoDrafts] = useState<Record<string, AdminVideoDto>>({});
  const [videoFilter, setVideoFilter] = useState<VideoFilter>("all");
  const [syncingVideos, setSyncingVideos] = useState(false);
  const [savingVideoId, setSavingVideoId] = useState<string | null>(null);

  // Cảnh báo link hỏng & bài cũ quá 12 tháng
  const [health, setHealth] = useState<AdminHealthSummaryDto | null>(null);
  const [runningHealth, setRunningHealth] = useState(false);

  // Thống kê nhu cầu độc giả & chuyển đổi
  const [insights, setInsights] = useState<AdminInsightsSnapshot | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [confirmBlockerPublish, setConfirmBlockerPublish] = useState(false);

  // Sơ đồ Mermaid qua Service Binding MERMAID_SVC
  const [diagrams, setDiagrams] = useState<AdminDiagramDto[]>([]);
  const [diagramsAvailable, setDiagramsAvailable] = useState(true);
  const [loadingDiagrams, setLoadingDiagrams] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const previewHtml = useMemo(
    () => (editing ? expandDiagramShortcodes(sanitizePreviewHtml(editing.contentHtml)) : ""),
    [editing?.contentHtml],
  );
  const auditReport = useMemo(
    () =>
      editing
        ? auditArticleDraft({
            title: editing.title,
            excerpt: editing.excerpt,
            coverUrl: editing.coverUrl,
            contentHtml: editing.contentHtml,
            healthSensitive: editing.healthSensitive,
          })
        : null,
    [editing],
  );
  useArticleEnhancer(previewRef, editorMode === "preview" ? previewHtml : undefined, undefined, null, {
    editableDiagrams: true,
  });

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Quản trị | Chăm sóc sức khoẻ chủ động";
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    const prevContent = meta.content;
    meta.content = "noindex, nofollow";
    return () => {
      document.title = prevTitle;
      if (created) meta?.remove();
      else if (meta) meta.content = prevContent;
    };
  }, []);

  const apiCall = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const res = await fetch(`/api${path}`, {
        credentials: "include",
        ...init,
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
          ...(init?.headers ?? {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = (json as { error?: { message?: string } }).error?.message ?? `Lỗi ${res.status}`;
        if (res.status === 401) {
          setAuthError(message);
        }
        throw new Error(message);
      }
      return json as T;
    },
    [authHeaders.Authorization],
  );

  const loadAll = useCallback(async () => {
    if (!signedIn) return;
    setLoading(true);
    setAuthError("");
    try {
      const [arts, vids, hlth, diags, ins] = await Promise.all([
        apiCall<AdminArticleDto[]>("/admin/articles"),
        apiCall<AdminVideoDto[]>("/admin/videos"),
        apiCall<AdminHealthSummaryDto>("/admin/health").catch(() => null),
        apiCall<AdminDiagramsResponse>("/admin/diagrams").catch(() => ({
          diagrams: [],
          serviceAvailable: false,
        })),
        apiCall<AdminInsightsSnapshot>("/admin/insights").catch(() => null),
      ]);
      setArticles(arts);
      setVideos(vids);
      setHealth(hlth);
      setDiagrams(diags.diagrams);
      setDiagramsAvailable(diags.serviceAvailable);
      setInsights(ins);
      setVideoDrafts(Object.fromEntries(vids.map((v) => [v.youtubeId, v])));
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, [apiCall, signedIn]);

  const refreshInsights = useCallback(async () => {
    setLoadingInsights(true);
    try {
      const ins = await apiCall<AdminInsightsSnapshot>("/admin/insights");
      setInsights(ins);
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setLoadingInsights(false);
    }
  }, [apiCall]);

  const refreshDiagrams = useCallback(async () => {
    setLoadingDiagrams(true);
    try {
      const res = await apiCall<AdminDiagramsResponse>("/admin/diagrams");
      setDiagrams(res.diagrams);
      setDiagramsAvailable(res.serviceAvailable);
    } catch {
      setDiagramsAvailable(false);
    } finally {
      setLoadingDiagrams(false);
    }
  }, [apiCall]);

  const generateDiagramFromArticle = useCallback(
    async (params: GenerateDiagramParams): Promise<AdminGenerateDiagramResponse> => {
      return apiCall<AdminGenerateDiagramResponse>("/admin/diagrams/generate", {
        method: "POST",
        body: JSON.stringify({ ...params, language: "vi" }),
      });
    },
    [apiCall],
  );

  const repairGeneratedDiagram = useCallback(
    async (code: string, error: string): Promise<AdminGenerateDiagramResponse> => {
      return apiCall<AdminGenerateDiagramResponse>("/admin/diagrams/repair", {
        method: "POST",
        body: JSON.stringify({ code, error }),
      });
    },
    [apiCall],
  );

  useEffect(() => {
    if (signedIn) void loadAll();
  }, [signedIn, loadAll]);

  const logout = async () => {
    await signOut();
    setArticles(null);
    setVideos(null);
    setHealth(null);
    setEditing(null);
    setMsg(null);
    setAuthError("");
  };

  const alertCount = (health?.brokenLinks.length ?? 0) + (health?.staleArticles.length ?? 0);

  const runHealthCheckNow = async () => {
    setRunningHealth(true);
    setMsg(null);
    try {
      const res = await apiCall<{
        run: { checkedUrls: number; brokenCount: number; staleArticlesCount: number };
        summary: AdminHealthSummaryDto;
      }>("/admin/health/run", { method: "POST" });
      setHealth(res.summary);
      const refreshedArts = await apiCall<AdminArticleDto[]>("/admin/articles");
      setArticles(refreshedArts);
      setMsg({
        kind: res.run.brokenCount > 0 || res.run.staleArticlesCount > 0 ? "err" : "ok",
        text: `Đã kiểm tra ${res.run.checkedUrls} liên kết: ${res.run.brokenCount} link hỏng, ${res.run.staleArticlesCount} bài quá 12 tháng.`,
      });
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setRunningHealth(false);
    }
  };

  const openArticleBySlug = (slug: string) => {
    const found = articles?.find((a) => a.slug === slug);
    if (!found) return;
    setTab("articles");
    setEditing(toForm(found));
    setEditorMode("edit");
    setMsg(null);
  };

  const filteredArticles = useMemo(() => {
    if (!articles) return [];
    const q = normalizeVi(articleQuery.trim());
    return articles.filter((a) => {
      if (articleFilter !== "all" && a.status !== articleFilter) return false;
      if (!q) return true;
      return normalizeVi(`${a.title} ${a.slug} ${TOPICS[a.topic]}`).includes(q);
    });
  }, [articles, articleFilter, articleQuery]);

  const filteredVideos = useMemo(() => {
    if (!videos) return [];
    return videos.filter((v) => videoFilter === "all" || v.status === videoFilter);
  }, [videos, videoFilter]);

  const uploadImage = async (file: File): Promise<string> => {
    // Dấu ấn in vào ảnh theo cài đặt "Duy Vo" (tab Duy Vo); lỗi tải cài đặt thì tải ảnh như thường
    const s = await fetch("/api/settings").then((r) => (r.ok ? (r.json() as Promise<PublicDuyVoSettings>) : null)).catch(() => null);
    const wm = s?.watermark.enabled && s.watermark.burnInUploads ? s.watermark.text : null;
    const blob = await shrinkImage(file, 1400, wm);
    const fd = new FormData();
    fd.append("file", blob, file.name);
    if (wm) fd.append("wm", "1");
    const res = await fetch("/api/admin/media", {
      method: "POST",
      credentials: "include",
      headers: authHeaders,
      body: fd,
    });
    const j = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
    if (!res.ok || !j.url) throw new Error(j.error?.message ?? `Tải ảnh lỗi ${res.status}`);
    return j.url;
  };


  const saveArticle = async (nextStatus?: ArticleStatus, bypassBlockers = false) => {
    if (!editing) return;
    const status = nextStatus ?? editing.status;
    if (status === "published" && auditReport && auditReport.blockers.length > 0 && !bypassBlockers) {
      setConfirmBlockerPublish(true);
      setMsg({
        kind: "err",
        text: "Phát hiện cụm từ nhạy cảm cần kiểm tra trước khi đăng. Hãy xem hộp Kiểm tra tuân thủ ở phía trên hoặc xác nhận nếu ngữ cảnh phù hợp.",
      });
      return;
    }
    setConfirmBlockerPublish(false);
    setSavingArticle(true);
    setMsg(null);
    try {
      const payload = {
        title: editing.title.trim(),
        slug: (editing.slug.trim() || slugify(editing.title)).trim(),
        excerpt: editing.excerpt.trim(),
        topic: editing.topic,
        isPillar: editing.isPillar,
        healthSensitive: editing.healthSensitive,
        status,
        coverUrl: editing.coverUrl.trim() || null,
        contentHtml: ensureHeadingIds(editing.contentHtml),
      };
      const saved = await apiCall<{ slug: string; status: ArticleStatus }>("/articles", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      const [refreshed, refreshedHealth] = await Promise.all([
        apiCall<AdminArticleDto[]>("/admin/articles"),
        apiCall<AdminHealthSummaryDto>("/admin/health").catch(() => health),
      ]);
      setArticles(refreshed);
      setHealth(refreshedHealth);
      const found = refreshed.find((x) => x.slug === saved.slug);
      setEditing(found ? toForm(found) : null);
      setMsg({
        kind: "ok",
        text: saved.status === "published" ? `Đã lưu và đăng bài /bai-viet/${saved.slug}.` : `Đã lưu nháp (${saved.slug}).`,
      });
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setSavingArticle(false);
    }
  };

  const patchVideoDraft = (id: string, patch: Partial<AdminVideoDto>) => {
    setVideoDrafts((prev) => {
      const current = prev[id];
      if (!current) return prev;
      return { ...prev, [id]: { ...current, ...patch } };
    });
  };

  const isVideoDirty = (orig: AdminVideoDto, draft?: AdminVideoDto): boolean => {
    if (!draft) return false;
    return (
      orig.topic !== draft.topic ||
      orig.pinned !== draft.pinned ||
      orig.status !== draft.status ||
      orig.startSeconds !== draft.startSeconds ||
      orig.isBo3 !== draft.isBo3 ||
      orig.nearProductAllowed !== draft.nearProductAllowed
    );
  };

  const saveVideo = async (orig: AdminVideoDto) => {
    const draft = videoDrafts[orig.youtubeId];
    if (!draft) return;
    const patch: AdminVideoPatch = {
      topic: draft.topic,
      pinned: draft.pinned,
      status: draft.status,
      startSeconds: Math.max(0, Math.floor(Number(draft.startSeconds) || 0)),
      isBo3: draft.isBo3,
      nearProductAllowed: draft.nearProductAllowed,
    };
    setSavingVideoId(orig.youtubeId);
    setMsg(null);
    try {
      const updated = await apiCall<AdminVideoDto>(`/admin/videos/${orig.youtubeId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setVideos((prev) => prev?.map((v) => (v.youtubeId === updated.youtubeId ? updated : v)) ?? null);
      setVideoDrafts((prev) => ({ ...prev, [updated.youtubeId]: updated }));
      setMsg({ kind: "ok", text: `Đã cập nhật video "${updated.title}".` });
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setSavingVideoId(null);
    }
  };

  const syncVideosNow = async () => {
    setSyncingVideos(true);
    setMsg(null);
    try {
      const res = await apiCall<{ inserted: number; updated: number; note?: string }>("/videos/sync", {
        method: "POST",
      });
      const refreshed = await apiCall<AdminVideoDto[]>("/admin/videos");
      setVideos(refreshed);
      setVideoDrafts(Object.fromEntries(refreshed.map((v) => [v.youtubeId, v])));
      setMsg({
        kind: "ok",
        text: res.note
          ? `Đồng bộ hoàn tất (${res.note}).`
          : `Đồng bộ kênh thành công: thêm mới ${res.inserted}, cập nhật ${res.updated}.`,
      });
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setSyncingVideos(false);
    }
  };

  // Màn hình đăng nhập bằng ADMIN_TOKEN (chỉ lưu trong sessionStorage)
  if (checking) return <main className="grid min-h-dvh place-items-center text-soft">Đang kiểm tra đăng nhập…</main>;
  if (!signedIn || (authError && !articles)) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-10">
        <form
          className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault();
            const t = String(new FormData(e.currentTarget).get("t") ?? "").trim();
            if (!t) return;
            setAuthError("");
            setMsg(null);
            setToken(t);
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wide text-leaf">Quản trị nội dung</p>
          <h1 className="mt-1 text-2xl font-extrabold text-deep">Đăng nhập /admin</h1>
          <GoogleSignInButton
            configured={googleOAuthConfigured}
            initialError={oauthError}
            onSuccess={async () => {
              setAuthError("");
              setMsg(null);
              return refreshSession();
            }}
          />
          <p className="mt-4 border-t border-black/10 pt-4 text-sm text-soft">
            Hoặc dùng mã quản trị dự phòng (chỉ lưu trong phiên trình duyệt, tự xoá khi đóng tab).
          </p>
          <label className="mt-4 block text-sm font-bold text-ink" htmlFor="admin-token-input">
            Mã quản trị (ADMIN_TOKEN)
          </label>
          <input
            id="admin-token-input"
            name="t"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Nhập mã quản trị…"
            className="mt-1.5 w-full rounded-2xl border border-black/15 bg-paper px-4 py-3 text-[16px]"
          />
          <button
            type="submit"
            className="mt-4 w-full rounded-full bg-deep py-3 font-bold text-white transition active:scale-[0.99]"
          >
            Vào trang quản trị
          </button>
          {(authError || msg?.kind === "err") && (
            <p className="mt-3 rounded-xl bg-[#fff1ec] p-3 text-sm text-[#a23b1c]">
              {authError || msg?.text}
            </p>
          )}
          <div className="mt-4 text-center">
            <Link to="/" className="text-sm font-semibold text-leaf underline">
              Về trang chủ
            </Link>
          </div>
        </form>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-paper pb-20">
      <header className="sticky top-0 z-20 border-b border-black/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold text-deep">Quản trị Bộ 3</h1>
            {email && <p className="truncate text-[11px] font-medium text-soft">{email}</p>}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5 text-sm sm:gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              title="Mở trang chủ trong tab mới"
              className="inline-flex items-center gap-1 rounded-full border border-leaf/30 bg-panel px-3 py-1.5 font-semibold text-leaf transition hover:bg-leaf/15"
            >
              <span>Xem trang</span>
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
            <Link
              to="/admin/hang-cho"
              className="rounded-full border border-black/15 px-3 py-1.5 font-semibold text-deep"
            >
              Hàng chờ AI
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-full border border-black/15 px-3 py-1.5 font-semibold text-soft"
            >
              Thoát
            </button>
          </div>
        </div>
        <nav className="mx-auto grid max-w-4xl grid-cols-5 border-t border-black/5 px-2 sm:px-4">
          <button
            type="button"
            onClick={() => {
              setTab("articles");
              setMsg(null);
            }}
            className={`whitespace-nowrap border-b-2 py-2.5 text-xs font-bold sm:text-sm ${
              tab === "articles" ? "border-deep text-deep" : "border-transparent text-soft"
            }`}
          >
            Bài ({articles?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("videos");
              setEditing(null);
              setMsg(null);
            }}
            className={`whitespace-nowrap border-b-2 py-2.5 text-xs font-bold sm:text-sm ${
              tab === "videos" ? "border-deep text-deep" : "border-transparent text-soft"
            }`}
          >
            Video ({videos?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("alerts");
              setEditing(null);
              setMsg(null);
            }}
            className={`whitespace-nowrap border-b-2 py-2.5 text-xs font-bold sm:text-sm ${
              tab === "alerts" ? "border-deep text-deep" : "border-transparent text-soft"
            }`}
          >
            Cảnh báo{" "}
            <span
              className={`ml-0.5 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] ${
                alertCount > 0 ? "bg-[#d9822b] text-white" : "bg-black/10 text-soft"
              }`}
            >
              {alertCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("insights");
              setEditing(null);
              setMsg(null);
            }}
            className={`whitespace-nowrap border-b-2 py-2.5 text-xs font-bold sm:text-sm ${
              tab === "insights" ? "border-deep text-deep" : "border-transparent text-soft"
            }`}
          >
            Thống kê
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("duyvo");
              setEditing(null);
              setMsg(null);
            }}
            className={`whitespace-nowrap border-b-2 py-2.5 text-xs font-bold sm:text-sm ${
              tab === "duyvo" ? "border-deep text-deep" : "border-transparent text-soft"
            }`}
          >
            Duy Vo
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-5">
        {alertCount > 0 && tab !== "alerts" && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-l-4 border-[#d9822b] bg-[#fff6ec] p-3.5 text-sm text-ink">
            <span>
              <b>Cảnh báo bảo trì:</b>{" "}
              {health?.brokenLinks.length ? `${health.brokenLinks.length} link hỏng` : ""}
              {health?.brokenLinks.length && health?.staleArticles.length ? " · " : ""}
              {health?.staleArticles.length ? `${health.staleArticles.length} bài quá 12 tháng` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                setTab("alerts");
                setEditing(null);
              }}
              className="rounded-full bg-[#d9822b] px-3 py-1 text-xs font-bold text-white"
            >
              Xem cảnh báo
            </button>
          </div>
        )}

        {msg && (
          <div
            role="status"
            className={`mb-4 flex items-start justify-between gap-3 rounded-2xl p-3.5 text-sm font-medium ${
              msg.kind === "ok"
                ? "border border-leaf/30 bg-panel text-deep"
                : "border border-[#d9822b]/40 bg-[#fff1ec] text-[#a23b1c]"
            }`}
          >
            <span>{msg.text}</span>
            <button type="button" onClick={() => setMsg(null)} className="text-xs font-bold underline">
              Đóng
            </button>
          </div>
        )}

        {loading && !articles && (
          <div className="space-y-3">
            <div className="h-24 animate-pulse rounded-2xl bg-black/5" />
            <div className="h-24 animate-pulse rounded-2xl bg-black/5" />
          </div>
        )}

        {/* TAB 1: QUẢN LÝ BÀI VIẾT */}
        {tab === "articles" && !editing && (
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", "Tất cả"],
                    ["published", "Đã đăng"],
                    ["draft", "Nháp"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setArticleFilter(val)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                      articleFilter === val
                        ? "bg-deep text-white"
                        : "border border-black/15 bg-white text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditing({ ...EMPTY_FORM });
                  setEditorMode("edit");
                  setMsg(null);
                }}
                className="rounded-full bg-sun px-4 py-2.5 text-sm font-extrabold text-deep shadow-sm"
              >
                + Soạn bài mới
              </button>
            </div>

            <input
              type="search"
              value={articleQuery}
              onChange={(e) => setArticleQuery(e.target.value)}
              placeholder="Tìm theo tiêu đề, slug hoặc chủ đề…"
              className="w-full rounded-2xl border border-black/15 bg-white px-4 py-2.5 text-[15px]"
            />

            {filteredArticles.length === 0 && (
              <p className="rounded-2xl bg-white p-6 text-center text-sm text-soft">
                Chưa có bài viết phù hợp bộ lọc hiện tại.
              </p>
            )}

            <div className="space-y-3">
              {filteredArticles.map((a) => (
                <article
                  key={a.slug}
                  className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        a.status === "published"
                          ? "bg-panel text-leaf"
                          : "bg-[#fff6ec] text-[#b45a0c]"
                      }`}
                    >
                      {a.status === "published" ? "Đã đăng" : "Nháp"}
                    </span>
                    <span className="rounded-full bg-paper px-2.5 py-0.5 font-semibold text-soft">
                      {TOPICS[a.topic]}
                    </span>
                    {a.isPillar && (
                      <span className="rounded-full bg-deep px-2.5 py-0.5 font-semibold text-white">
                        Trụ cột
                      </span>
                    )}
                    {a.healthSensitive && (
                      <span className="rounded-full bg-[#fff1ec] px-2.5 py-0.5 font-semibold text-[#a23b1c]">
                        Nhạy cảm sức khoẻ
                      </span>
                    )}
                    {a.needsReview && (
                      <span className="rounded-full bg-[#fff6ec] px-2.5 py-0.5 font-bold text-[#b45a0c]">
                        Quá 12 tháng
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-base font-extrabold leading-snug text-deep">{a.title}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-soft">{a.excerpt}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-soft">
                    <span>
                      /{a.slug} · {a.readingMinutes} phút ·{" "}
                      {new Date(a.updatedAt).toLocaleDateString("vi-VN")}
                    </span>
                    <div className="flex items-center gap-2">
                      {a.status === "published" && (
                        <Link
                          to={`/bai-viet/${a.slug}`}
                          target="_blank"
                          rel="noopener"
                          className="rounded-full border border-black/15 px-3 py-1.5 font-semibold text-deep"
                        >
                          Mở bài
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(toForm(a));
                          setEditorMode("edit");
                          setMsg(null);
                        }}
                        className="rounded-full bg-deep px-3.5 py-1.5 font-bold text-white"
                      >
                        Sửa bài
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TRÌNH SOẠN & XEM TRƯỚC BÀI VIẾT */}
        {tab === "articles" && editing && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setEditorMode("edit");
                }}
                className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-sm font-bold text-deep"
              >
                ← Danh sách bài
              </button>
              <div className="inline-flex rounded-full border border-black/15 bg-white p-0.5 text-sm">
                <button
                  type="button"
                  onClick={() => setEditorMode("edit")}
                  className={`rounded-full px-3.5 py-1 font-bold ${
                    editorMode === "edit" ? "bg-deep text-white" : "text-soft"
                  }`}
                >
                  Soạn thảo
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode("preview")}
                  className={`rounded-full px-3.5 py-1 font-bold ${
                    editorMode === "preview" ? "bg-deep text-white" : "text-soft"
                  }`}
                >
                  Xem trước
                </button>
              </div>
            </div>

            {editorMode === "edit" ? (
              <div className="space-y-4 rounded-3xl border border-black/10 bg-white p-4 shadow-sm sm:p-6">
                <div>
                  <label className="block text-sm font-bold text-deep" htmlFor="art-title">
                    Tiêu đề bài viết
                  </label>
                  <input
                    id="art-title"
                    value={editing.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setEditing((cur) =>
                        cur
                          ? {
                              ...cur,
                              title,
                              slug: cur.slugManual ? cur.slug : slugify(title),
                            }
                          : cur,
                      );
                    }}
                    placeholder="Ví dụ: Cách pha cỏ lúa mì non dễ uống mỗi sáng"
                    className="mt-1 w-full rounded-2xl border border-black/15 bg-paper px-3.5 py-2.5 text-[16px]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-bold text-deep" htmlFor="art-slug">
                      Slug (đường dẫn /bai-viet/…)
                    </label>
                    <input
                      id="art-slug"
                      value={editing.slug}
                      onChange={(e) =>
                        setEditing({ ...editing, slug: e.target.value, slugManual: true })
                      }
                      placeholder="tu-dong-tao-tu-tieu-de"
                      className="mt-1 w-full rounded-2xl border border-black/15 bg-paper px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-deep" htmlFor="art-topic">
                      Chủ đề
                    </label>
                    <select
                      id="art-topic"
                      value={editing.topic}
                      onChange={(e) => setEditing({ ...editing, topic: e.target.value as Topic })}
                      className="mt-1 w-full rounded-2xl border border-black/15 bg-paper px-3.5 py-2.5 text-[15px]"
                    >
                      {TOPIC_ENTRIES.map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-deep" htmlFor="art-excerpt">
                    Tóm tắt ngắn (tối đa 300 ký tự)
                  </label>
                  <textarea
                    id="art-excerpt"
                    rows={2}
                    maxLength={300}
                    value={editing.excerpt}
                    onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                    placeholder="Tóm tắt nội dung chính cho thẻ bài và SEO…"
                    className="mt-1 w-full rounded-2xl border border-black/15 bg-paper px-3.5 py-2.5 text-[15px]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-bold text-deep" htmlFor="art-status">
                      Trạng thái
                    </label>
                    <select
                      id="art-status"
                      value={editing.status}
                      onChange={(e) =>
                        setEditing({ ...editing, status: e.target.value as ArticleStatus })
                      }
                      className="mt-1 w-full rounded-2xl border border-black/15 bg-paper px-3.5 py-2.5 text-[15px]"
                    >
                      <option value="draft">Nháp (chưa hiện công khai)</option>
                      <option value="published">Đã đăng (hiển thị công khai)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-deep" htmlFor="art-cover">
                      Ảnh bìa &amp; chia sẻ OG 1200×630 (tuỳ chọn)
                    </label>
                    <input
                      id="art-cover"
                      value={editing.coverUrl}
                      onChange={(e) => setEditing({ ...editing, coverUrl: e.target.value })}
                      placeholder="/media/img/bo3-thuc-te.jpg hoặc /diagrams/slug.og.png"
                      className="mt-1 w-full rounded-2xl border border-black/15 bg-paper px-3.5 py-2.5 text-sm"
                    />
                    {editing.coverUrl.trim() && (
                      <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-black/10 bg-paper p-2">
                        <img
                          src={editing.coverUrl.trim()}
                          alt="Xem trước ảnh chia sẻ"
                          className="h-12 w-[92px] shrink-0 rounded-md border border-black/10 bg-white object-cover"
                        />
                        <div className="min-w-0 text-[11px] text-soft">
                          <p className="font-semibold text-deep">
                            {editing.coverUrl.trim().endsWith(".og.png")
                              ? "Ảnh OG 1200×630 từ Sơ đồ / Infographic"
                              : "Ảnh bìa & chia sẻ Facebook/Zalo"}
                          </p>
                          <p className="truncate font-mono text-[10px]">{editing.coverUrl.trim()}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="flex items-start gap-2.5 rounded-2xl border border-black/10 bg-paper p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={editing.isPillar}
                      onChange={(e) => setEditing({ ...editing, isPillar: e.target.checked })}
                      className="mt-0.5 h-4 w-4 accent-deep"
                    />
                    <span>
                      <b className="block text-deep">Bài trụ cột (Pillar)</b>
                      <span className="text-xs text-soft">Ưu tiên hiển thị ở bản đồ kiến thức & bài liên quan.</span>
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 rounded-2xl border border-black/10 bg-paper p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={editing.healthSensitive}
                      onChange={(e) =>
                        setEditing({ ...editing, healthSensitive: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-deep"
                    />
                    <span>
                      <b className="block text-deep">Nhạy cảm sức khoẻ / bệnh lý</b>
                      <span className="text-xs text-soft">Tự ẩn khối sản phẩm và chỉ ghép video tuân thủ quy định.</span>
                    </span>
                  </label>
                </div>

                <DiagramPickerPanel
                  diagrams={diagrams}
                  serviceAvailable={diagramsAvailable}
                  loading={loadingDiagrams}
                  articleSlug={editing.slug}
                  articleTitle={editing.title}
                  articleExcerpt={editing.excerpt}
                  articleContentHtml={editing.contentHtml}
                  currentCoverUrl={editing.coverUrl}
                  onRefresh={() => void refreshDiagrams()}
                  onInsertShortcode={(code) => {
                    setEditing((ed) =>
                      ed ? { ...ed, contentHtml: `${ed.contentHtml}\n<p>${code}</p>\n` } : ed,
                    );
                    setMsg({ kind: "ok", text: `Đã chèn shortcode sơ đồ: ${code}` });
                  }}
                  onUseAsCover={(ogUrl, title) => {
                    setEditing((ed) => (ed ? { ...ed, coverUrl: ogUrl } : ed));
                    setMsg({
                      kind: "ok",
                      text: `Đã đặt ảnh OG 1200×630 từ sơ đồ "${title}" (${ogUrl}) làm ảnh bìa chia sẻ.`,
                    });
                  }}
                  onGenerateDiagram={generateDiagramFromArticle}
                  onRepairDiagram={repairGeneratedDiagram}
                />

                <div>
                  <p className="mb-2 text-sm font-bold text-deep">Nội dung bài viết</p>
                  <RichEditor
                    value={editing.contentHtml}
                    onChange={(html) => setEditing((ed) => (ed ? { ...ed, contentHtml: html } : ed))}
                    onUpload={uploadImage}
                    snippets={SNIPPETS}
                  />
                </div>
              </div>
            ) : (
              <article className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm sm:p-8">
                <p className="text-xs font-bold uppercase tracking-wide text-leaf">
                  {TOPICS[editing.topic]}
                  {editing.isPillar ? " · Bài trụ cột" : ""}
                </p>
                <h2 className="mt-2 text-2xl font-extrabold leading-tight text-deep sm:text-3xl">
                  {editing.title || "(Chưa có tiêu đề)"}
                </h2>
                {editing.excerpt && <p className="mt-2 text-sm text-soft">{editing.excerpt}</p>}
                <div
                  ref={previewRef}
                  className="prose-bo3 mt-6"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
                {!editing.healthSensitive ? (
                  <ProductConsultBlock medium={`preview-${editing.slug || "moi"}`} />
                ) : (
                  <p className="mt-8 rounded-2xl border-l-4 border-[#d9822b] bg-[#fff6ec] p-4 text-sm text-ink">
                    Đã bật cờ <b>Nhạy cảm sức khoẻ</b>: khối tư vấn sản phẩm được tự động ẩn trên bài công khai theo quy định tuân thủ.
                  </p>
                )}
              </article>
            )}

            {auditReport && (
              <ArticleAuditPanel
                report={auditReport}
                onEnableHealthSensitive={() => {
                  setEditing((ed) => (ed ? { ...ed, healthSensitive: true } : ed));
                  setMsg({ kind: "ok", text: "Đã bật cờ Nhạy cảm sức khoẻ cho bài viết." });
                }}
              />
            )}

            {confirmBlockerPublish && (
              <div className="rounded-2xl border border-[#d9822b]/50 bg-[#fff1ec] p-4 text-sm text-[#a23b1c]">
                <p className="font-bold">Bài viết đang có cảnh báo tuân thủ ở trên. Bạn có chắc muốn đăng ngay không?</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmBlockerPublish(false)}
                    className="rounded-full border border-[#a23b1c]/30 bg-white px-4 py-1.5 text-xs font-bold text-[#a23b1c]"
                  >
                    Quay lại sửa bài
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveArticle("published", true)}
                    className="rounded-full bg-[#a23b1c] px-4 py-1.5 text-xs font-bold text-white"
                  >
                    Đã kiểm tra ngữ cảnh, vẫn đăng
                  </button>
                </div>
              </div>
            )}

            <div className="sticky bottom-3 z-10 flex flex-wrap gap-2 rounded-3xl border border-black/10 bg-white/95 p-3 shadow-lg backdrop-blur">
              <button
                type="button"
                disabled={savingArticle}
                onClick={() => void saveArticle("draft")}
                className="flex-1 rounded-full border border-black/20 bg-white py-3 text-sm font-bold text-deep disabled:opacity-50"
              >
                {savingArticle ? "Đang lưu…" : "Lưu nháp"}
              </button>
              <button
                type="button"
                disabled={savingArticle}
                onClick={() => void saveArticle("published")}
                className="flex-1 rounded-full bg-deep py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {savingArticle ? "Đang lưu…" : "Lưu và đăng"}
              </button>
            </div>
          </section>
        )}

        {/* TAB 2: QUẢN LÝ VIDEO */}
        {tab === "videos" && (
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", "Tất cả"],
                    ["published", "Đang hiện"],
                    ["pending", "Chờ duyệt"],
                    ["hidden", "Đã ẩn"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setVideoFilter(val)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                      videoFilter === val
                        ? "bg-deep text-white"
                        : "border border-black/15 bg-white text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={syncingVideos}
                onClick={() => void syncVideosNow()}
                className="rounded-full bg-sun px-4 py-2.5 text-sm font-extrabold text-deep shadow-sm disabled:opacity-60"
              >
                {syncingVideos ? "Đang đồng bộ kênh…" : "Đồng bộ kênh ngay"}
              </button>
            </div>

            {filteredVideos.length === 0 && (
              <p className="rounded-2xl bg-white p-6 text-center text-sm text-soft">
                Chưa có video nào trong mục này. Bấm "Đồng bộ kênh ngay" để lấy từ kênh YouTube.
              </p>
            )}

            <div className="space-y-3">
              {filteredVideos.map((orig) => {
                const draft = videoDrafts[orig.youtubeId] ?? orig;
                const dirty = isVideoDirty(orig, draft);
                const busy = savingVideoId === orig.youtubeId;
                return (
                  <article
                    key={orig.youtubeId}
                    className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm"
                  >
                    <div className="flex gap-3">
                      <img
                        src={`https://i.ytimg.com/vi/${orig.youtubeId}/mqdefault.jpg`}
                        alt={orig.title}
                        loading="lazy"
                        className="h-20 w-32 shrink-0 rounded-xl object-cover bg-black/10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                          <span
                            className={`rounded-full px-2 py-0.5 ${
                              draft.status === "published"
                                ? "bg-panel text-leaf"
                                : draft.status === "pending"
                                  ? "bg-[#fff6ec] text-[#b45a0c]"
                                  : "bg-black/10 text-soft"
                            }`}
                          >
                            {VIDEO_STATUS_LABEL[draft.status]}
                          </span>
                          {draft.pinned && (
                            <span className="rounded-full bg-sun px-2 py-0.5 text-deep">Đã ghim</span>
                          )}
                        </div>
                        <h3 className="mt-1 line-clamp-2 text-sm font-extrabold text-deep">
                          {orig.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-soft">
                          ID: {orig.youtubeId}
                          {orig.publishedAt
                            ? ` · ${new Date(orig.publishedAt).toLocaleDateString("vi-VN")}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                      <label className="text-xs font-bold text-deep">
                        Chủ đề
                        <select
                          value={draft.topic}
                          onChange={(e) =>
                            patchVideoDraft(orig.youtubeId, { topic: e.target.value as Topic })
                          }
                          className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-sm font-normal"
                        >
                          {TOPIC_ENTRIES.map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-xs font-bold text-deep">
                        Hiển thị
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            patchVideoDraft(orig.youtubeId, {
                              status: e.target.value as VideoStatus,
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-sm font-normal"
                        >
                          <option value="published">Đang hiện</option>
                          <option value="pending">Chờ duyệt</option>
                          <option value="hidden">Ẩn video</option>
                        </select>
                      </label>

                      <label className="text-xs font-bold text-deep">
                        Mốc bắt đầu (giây · {formatSeconds(draft.startSeconds)})
                        <input
                          type="number"
                          min={0}
                          max={86400}
                          value={draft.startSeconds}
                          onChange={(e) =>
                            patchVideoDraft(orig.youtubeId, {
                              startSeconds: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-black/15 bg-paper px-2.5 py-2 text-sm font-normal"
                        />
                      </label>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            patchVideoDraft(orig.youtubeId, { pinned: !draft.pinned })
                          }
                          className={`rounded-full border px-3 py-1.5 font-bold ${
                            draft.pinned
                              ? "border-deep bg-deep text-white"
                              : "border-black/15 bg-paper text-ink"
                          }`}
                        >
                          {draft.pinned ? "Đang ghim" : "Ghim lên đầu"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patchVideoDraft(orig.youtubeId, {
                              status: draft.status === "hidden" ? "published" : "hidden",
                            })
                          }
                          className="rounded-full border border-black/15 bg-paper px-3 py-1.5 font-bold text-ink"
                        >
                          {draft.status === "hidden" ? "Hiện lại" : "Ẩn nhanh"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patchVideoDraft(orig.youtubeId, {
                              nearProductAllowed: !draft.nearProductAllowed,
                            })
                          }
                          className={`rounded-full border px-3 py-1.5 font-semibold ${
                            draft.nearProductAllowed
                              ? "border-leaf/40 bg-panel text-deep"
                              : "border-[#d9822b]/40 bg-[#fff6ec] text-[#a23b1c]"
                          }`}
                        >
                          {draft.nearProductAllowed ? "Hợp đặt cạnh sản phẩm" : "Không đặt cạnh SP"}
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={!dirty || busy}
                        onClick={() => void saveVideo(orig)}
                        className="rounded-full bg-deep px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
                      >
                        {busy ? "Đang lưu…" : "Lưu video"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 4: DẤU ẤN, TÀI TRỢ, GIAO LƯU DUY VO */}
        {tab === "duyvo" && <DuyVoPanel apiCall={apiCall} />}

        {/* TAB 3: CẢNH BÁO LINK HỎNG & BÀI CŨ QUÁ 12 THÁNG */}
        {tab === "alerts" && (
          <section className="space-y-5">
            <div className="flex flex-col gap-3 rounded-3xl border border-black/10 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <h2 className="text-base font-extrabold text-deep">
                  Kiểm tra định kỳ ngày 1 hằng tháng
                </h2>
                <p className="mt-0.5 text-xs text-soft">
                  Đã kiểm tra {health?.totalLinksChecked ?? 0} liên kết
                  {health?.lastCheckedAt
                    ? ` · Lần gần nhất: ${new Date(health.lastCheckedAt).toLocaleString("vi-VN")}`
                    : " · Chưa chạy kiểm tra lần nào"}
                </p>
              </div>
              <button
                type="button"
                disabled={runningHealth}
                onClick={() => void runHealthCheckNow()}
                className="rounded-full bg-sun px-4 py-2.5 text-sm font-extrabold text-deep shadow-sm disabled:opacity-60"
              >
                {runningHealth ? "Đang kiểm tra HEAD…" : "Kiểm tra link & bài cũ ngay"}
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-extrabold text-deep">
                Link hỏng ({health?.brokenLinks.length ?? 0})
              </h3>
              {!health || health.brokenLinks.length === 0 ? (
                <p className="rounded-2xl bg-white p-5 text-sm text-soft">
                  Không phát hiện liên kết hỏng trong thư viện tài liệu và nội dung bài viết.
                </p>
              ) : (
                health.brokenLinks.map((lnk) => (
                  <article
                    key={lnk.id}
                    className="rounded-2xl border-l-4 border-[#d9822b] bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="rounded-full bg-[#fff1ec] px-2.5 py-0.5 font-bold text-[#a23b1c]">
                        {lnk.statusCode ? `HTTP ${lnk.statusCode}` : "Lỗi kết nối"}
                      </span>
                      <span className="rounded-full bg-panel px-2.5 py-0.5 font-semibold text-deep">
                        {lnk.sourceType === "ref" ? `Thư viện #${lnk.sourceId}` : `Bài: ${lnk.sourceId}`}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-deep">{lnk.sourceTitle}</p>
                    <a
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block break-all text-xs font-medium text-leaf underline"
                    >
                      {lnk.url}
                    </a>
                    {lnk.error && <p className="mt-1 text-xs text-[#a23b1c]">{lnk.error}</p>}
                    <div className="mt-2.5 flex items-center justify-between text-xs text-soft">
                      <span>Kiểm tra: {new Date(lnk.checkedAt).toLocaleDateString("vi-VN")}</span>
                      {lnk.sourceType === "article" && (
                        <button
                          type="button"
                          onClick={() => openArticleBySlug(lnk.sourceId)}
                          className="rounded-full bg-deep px-3 py-1 font-bold text-white"
                        >
                          Sửa bài
                        </button>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-extrabold text-deep">
                Bài viết quá 12 tháng chưa cập nhật ({health?.staleArticles.length ?? 0})
              </h3>
              {!health || health.staleArticles.length === 0 ? (
                <p className="rounded-2xl bg-white p-5 text-sm text-soft">
                  Tất cả bài viết đều đã được cập nhật trong vòng 12 tháng qua.
                </p>
              ) : (
                health.staleArticles.map((st) => (
                  <article
                    key={st.slug}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-l-4 border-[#d9822b] bg-white p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="rounded-full bg-[#fff6ec] px-2.5 py-0.5 font-bold text-[#b45a0c]">
                          {st.monthsOld} tháng trước
                        </span>
                        <span className="rounded-full bg-paper px-2.5 py-0.5 font-semibold text-soft">
                          {TOPICS[st.topic]}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-extrabold text-deep">{st.title}</p>
                      <p className="text-xs text-soft">
                        Cập nhật lần cuối: {new Date(st.updatedAt).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openArticleBySlug(st.slug)}
                      className="rounded-full bg-deep px-3.5 py-2 text-xs font-bold text-white"
                    >
                      Cập nhật ngay
                    </button>
                  </article>
                ))
              )}
            </div>
          </section>
        )}
        {/* TAB 4: THỐNG KÊ NHU CẦU ĐỘC GIẢ & CHUYỂN ĐỔI */}
        {tab === "insights" && (
          <InsightsPanel
            data={insights}
            loading={loadingInsights}
            onRefresh={() => void refreshInsights()}
            onDraftFromTopic={(query) => {
              const title = `Giải đáp: ${query.charAt(0).toUpperCase()}${query.slice(1)}`;
              setTab("articles");
              setEditing({
                ...EMPTY_FORM,
                title,
                slug: slugify(title),
                excerpt: `Tổng hợp thông tin khoa học và lưu ý an toàn về chủ đề "${query}" trong chuỗi kiến thức Bộ 3 dinh dưỡng xanh.`,
                contentHtml: `<div class="sum"><b>Tóm tắt nhanh</b><p>Giải đáp câu hỏi nhiều bà con tìm kiếm về "${query}" dựa trên tài liệu công khai.</p></div>\n<h2 id="tong-quan">1. Tổng quan về ${query}</h2>\n<p></p>\n<h2 id="luu-y">2. Lưu ý khi áp dụng</h2>\n<p>Sản phẩm là thực phẩm bổ sung, không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.</p>`,
              });
              setEditorMode("edit");
              setMsg({ kind: "ok", text: `Đã tạo bản nháp từ từ khoá độc giả tìm kiếm: "${query}".` });
            }}
          />
        )}
      </main>
    </div>
  );
}
