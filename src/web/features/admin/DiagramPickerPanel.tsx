import { useMemo, useState } from "react";
import {
  MERMAID_EDITOR_BASE,
  type AdminDiagramDto,
  type AdminGenerateDiagramResponse,
  type DiagramDetailOption,
  type DiagramDirectionOption,
  type DiagramKindOption,
} from "@shared/mermaidRpc";
import { buildDiagramShortcode, isValidDiagramSlug } from "@shared/diagramShortcode";
import { BO3_CORE_DIAGRAM_PRESETS, buildPresetEditorUrl } from "@shared/bo3DiagramPresets";
import { normalizeVi } from "@shared/text";

const PROVIDER_LABELS: Record<string, string> = {
  mermaid_svc: "MERMAID_SVC",
  gemini: "Gemini AI",
  workers_ai: "Cloudflare Workers AI",
  local_template: "Tạo cấu trúc cục bộ",
};

export interface GenerateDiagramParams {
  sourceText: string;
  kind: DiagramKindOption;
  direction: DiagramDirectionOption;
  detail: DiagramDetailOption;
}

interface DiagramPickerPanelProps {
  diagrams: AdminDiagramDto[];
  serviceAvailable: boolean;
  loading: boolean;
  articleSlug?: string;
  articleTitle?: string;
  articleExcerpt?: string;
  articleContentHtml?: string;
  currentCoverUrl?: string;
  onRefresh: () => void;
  onInsertShortcode: (shortcode: string) => void;
  onUseAsCover?: (ogUrl: string, title: string) => void;
  onGenerateDiagram?: (params: GenerateDiagramParams) => Promise<AdminGenerateDiagramResponse>;
  onRepairDiagram?: (code: string, error: string) => Promise<AdminGenerateDiagramResponse>;
}

function stripHtmlForPrompt(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatDateVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) return "";
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Khối quản lý sơ đồ Mermaid & AntV Infographic từ MERMAID_SVC: chọn chèn, đặt ảnh OG và gọi AI sinh sơ đồ. */
export function DiagramPickerPanel({
  diagrams,
  serviceAvailable,
  loading,
  articleSlug = "",
  articleTitle = "",
  articleExcerpt = "",
  articleContentHtml = "",
  currentCoverUrl = "",
  onRefresh,
  onInsertShortcode,
  onUseAsCover,
  onGenerateDiagram,
  onRepairDiagram,
}: DiagramPickerPanelProps) {
  const [open, setOpen] = useState(false);
  const [activeView, setActiveView] = useState<"library" | "presets" | "ai">("library");
  const [engineFilter, setEngineFilter] = useState<"all" | "infographic" | "mermaid">("all");
  const [search, setSearch] = useState("");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [manualSlug, setManualSlug] = useState("");
  const [manualCaption, setManualCaption] = useState("");
  const [manualFormat, setManualFormat] = useState<"png" | "svg">("png");
  const [manualErr, setManualErr] = useState("");

  const liveBySlug = useMemo(() => new Map(diagrams.map((d) => [d.slug, d])), [diagrams]);
  const syncedPresetCount = useMemo(
    () => BO3_CORE_DIAGRAM_PRESETS.filter((p) => liveBySlug.has(p.slug)).length,
    [liveBySlug],
  );

  // Trạng thái AI tạo sơ đồ từ nội dung bài viết
  const [sourceText, setSourceText] = useState("");
  const [kind, setKind] = useState<DiagramKindOption>("auto");
  const [direction, setDirection] = useState<DiagramDirectionOption>("TD");
  const [detail, setDetail] = useState<DiagramDetailOption>("normal");
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<AdminGenerateDiagramResponse | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [repairHint, setRepairHint] = useState("");
  const [repairing, setRepairing] = useState(false);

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
    const q = normalizeVi(search.trim());
    return diagrams.filter((d) => {
      if (engineFilter !== "all" && d.engine !== engineFilter) return false;
      if (!q) return true;
      return normalizeVi(`${d.title} ${d.slug} ${d.diagramType ?? ""}`).includes(q);
    });
  }, [diagrams, engineFilter, search]);

  const copyCode = async (slug: string, title: string) => {
    const code = buildDiagramShortcode(slug, title);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug((cur) => (cur === slug ? null : cur)), 1800);
    } catch {
      onInsertShortcode(code);
    }
  };

  const insertManualShortcode = () => {
    const slug = manualSlug.trim().toLowerCase();
    if (!isValidDiagramSlug(slug)) {
      setManualErr("Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang (vd: bo3-lich-uong-ngay).");
      return;
    }
    setManualErr("");
    onInsertShortcode(buildDiagramShortcode(slug, manualCaption.trim() || slug, manualFormat));
    setManualSlug("");
    setManualCaption("");
  };

  const fillFromArticle = () => {
    const body = stripHtmlForPrompt(articleContentHtml).slice(0, 2600);
    const pieces = [
      articleTitle.trim() ? `Tiêu đề: ${articleTitle.trim()}` : "",
      articleExcerpt.trim() ? `Tóm tắt: ${articleExcerpt.trim()}` : "",
      body ? `Nội dung chính:\n${body}` : "",
    ].filter(Boolean);
    setSourceText(pieces.join("\n\n"));
    setAiError(null);
  };

  const handleGenerate = async () => {
    if (!onGenerateDiagram) return;
    const text = sourceText.trim();
    if (text.length < 15) {
      setAiError("Vui lòng nhập hoặc bấm 'Lấy từ bài đang soạn' (tối thiểu 15 ký tự).");
      return;
    }
    setGenerating(true);
    setAiError(null);
    try {
      const res = await onGenerateDiagram({ sourceText: text, kind, direction, detail });
      setGenerated(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Không gọi được AI tạo sơ đồ.");
    } finally {
      setGenerating(false);
    }
  };

  const handleRepair = async () => {
    if (!onRepairDiagram || !generated?.code) return;
    setRepairing(true);
    setAiError(null);
    try {
      const res = await onRepairDiagram(
        generated.code,
        repairHint.trim() || "Tối ưu bố cục rõ ràng, ngắn gọn bằng tiếng Việt và đảm bảo cú pháp Mermaid hợp lệ.",
      );
      setGenerated(res);
      setRepairHint("");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Không sửa được mã sơ đồ.");
    } finally {
      setRepairing(false);
    }
  };

  const copyGeneratedMermaid = async () => {
    if (!generated?.code) return;
    try {
      await navigator.clipboard.writeText(generated.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      /* bỏ qua nếu trình duyệt chặn clipboard */
    }
  };

  return (
    <div className="rounded-2xl border border-[#16452a]/15 bg-paper p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-left text-sm font-bold text-deep"
        >
          <span>{open ? "▾" : "▸"}</span>
          <span>Sơ đồ &amp; Infographic ({diagrams.length})</span>
          {!serviceAvailable && (
            <span className="text-xs font-semibold text-soft">· Chế độ chèn nhanh &amp; AI trực tiếp</span>
          )}
        </button>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {onGenerateDiagram && (
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                setActiveView("ai");
                if (!sourceText.trim() && (articleTitle || articleContentHtml)) {
                  fillFromArticle();
                }
              }}
              className="rounded-lg bg-deep px-2.5 py-1.5 font-bold text-white transition hover:brightness-110"
            >
              Tạo sơ đồ từ bài viết
            </button>
          )}
          <a
            href={MERMAID_EDITOR_BASE}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 font-semibold text-deep hover:border-deep/40"
          >
            Mở trình vẽ ↗
          </a>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 font-semibold text-soft hover:text-deep disabled:opacity-50"
          >
            {loading ? "Đang tải…" : "Làm mới"}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 space-y-3 border-t border-black/10 pt-3">
          {/* Thanh chuyển đổi: Thư viện sơ đồ đã lưu | Bộ 5 sơ đồ chuẩn | AI tạo sơ đồ mới */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap rounded-lg bg-white p-0.5 text-xs ring-1 ring-black/10">
              <button
                type="button"
                onClick={() => setActiveView("library")}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 font-bold transition ${
                  activeView === "library" ? "bg-deep text-white" : "text-soft hover:text-deep"
                }`}
              >
                Kho đã lưu ({diagrams.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveView("presets")}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 font-bold transition ${
                  activeView === "presets" ? "bg-deep text-white" : "text-soft hover:text-deep"
                }`}
              >
                5 sơ đồ trụ cột ({syncedPresetCount}/{BO3_CORE_DIAGRAM_PRESETS.length})
              </button>
              {onGenerateDiagram && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveView("ai");
                    if (!sourceText.trim() && (articleTitle || articleContentHtml)) {
                      fillFromArticle();
                    }
                  }}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 font-bold transition ${
                    activeView === "ai" ? "bg-deep text-white" : "text-soft hover:text-deep"
                  }`}
                >
                  AI vẽ từ nội dung bài
                </button>
              )}
            </div>
            <p className="text-[11px] text-soft">
              Lưu với dự án <b className="text-deep">bo3dinhduong</b> trên mermaid.duyvo.win để đồng bộ tự động.
            </p>
          </div>

          {activeView === "presets" ? (
            <div className="space-y-2.5">
              <p className="text-xs text-soft">
                Bấm <b>Mở mẫu vẽ tay ↗</b> để nạp sẵn mã Mermaid vào <span className="font-semibold text-deep">mermaid.duyvo.win</span> (bật sẵn chế độ vẽ tay <code className="rounded bg-white px-1">rough: true</code>), chọn dự án <b>bo3dinhduong</b> và lưu đúng slug gợi ý.
              </p>
              <div className="grid gap-2.5">
                {BO3_CORE_DIAGRAM_PRESETS.map((preset) => {
                  const live = liveBySlug.get(preset.slug);
                  const isCurrentArticle = articleSlug.trim() === preset.articleSlug;
                  return (
                    <div
                      key={preset.slug}
                      className={`rounded-xl border bg-white p-3 ${
                        isCurrentArticle ? "border-leaf/60 ring-1 ring-leaf/25" : "border-black/10"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                            <code className="font-mono font-bold text-deep">{preset.slug}</code>
                            <span className="text-soft">· {preset.articlePath}</span>
                            {isCurrentArticle && (
                              <span className="font-bold text-leaf">· Khớp bài đang soạn</span>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-extrabold text-deep">{preset.title}</p>
                          <p className="mt-0.5 text-[11px] text-soft">{preset.summary}</p>
                        </div>
                        <span
                          className={`shrink-0 text-[11px] font-bold ${
                            live ? "text-leaf" : "text-[#b45a0c]"
                          }`}
                        >
                          {live ? `✓ Đã đồng bộ (v${live.version})` : "Chưa tạo"}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => onInsertShortcode(buildDiagramShortcode(preset.slug, preset.caption))}
                          className="rounded-lg bg-deep px-2.5 py-1 font-bold text-white transition hover:brightness-110"
                        >
                          + Chèn shortcode
                        </button>
                        {live ? (
                          <a
                            href={live.editUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-leaf/40 bg-panel px-2.5 py-1 font-bold text-leaf"
                          >
                            Sửa trên mermaid.duyvo.win ↗
                          </a>
                        ) : (
                          <a
                            href={buildPresetEditorUrl(preset)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-leaf/40 bg-panel px-2.5 py-1 font-bold text-leaf"
                          >
                            Mở mẫu vẽ tay ↗
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void copyCode(preset.slug, preset.caption)}
                          className="rounded-lg border border-black/15 bg-paper px-2 py-1 font-semibold text-deep"
                        >
                          {copiedSlug === preset.slug ? "Đã chép" : "Chép mã"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeView === "library" ? (
            !serviceAvailable ? (
              <div className="space-y-3 rounded-xl border border-black/10 bg-white p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-deep">
                      Chèn nhanh sơ đồ theo slug (tự đồng bộ khi mermaidliveeditor kết nối)
                    </p>
                    <p className="mt-0.5 text-[11px] text-soft">
                      Chọn sẵn trong mục <b>5 sơ đồ trụ cột</b>, dùng <b>AI vẽ từ nội dung bài</b>, hoặc nhập slug sơ đồ đã lưu trên{" "}
                      <a
                        href={MERMAID_EDITOR_BASE}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-leaf underline"
                      >
                        mermaid.duyvo.win ↗
                      </a>{" "}
                      để chèn trực tiếp vào bài.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setActiveView("presets")}
                      className="rounded-lg border border-leaf/40 bg-panel px-2.5 py-1 font-bold text-leaf"
                    >
                      Mở 5 sơ đồ trụ cột
                    </button>
                    {onGenerateDiagram && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveView("ai");
                          if (!sourceText.trim() && (articleTitle || articleContentHtml)) fillFromArticle();
                        }}
                        className="rounded-lg bg-deep px-2.5 py-1 font-bold text-white"
                      >
                        AI vẽ sơ đồ ngay
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto_auto]">
                  <input
                    type="text"
                    value={manualSlug}
                    onChange={(e) => {
                      setManualSlug(e.target.value);
                      if (manualErr) setManualErr("");
                    }}
                    placeholder="Slug sơ đồ (vd: bo3-lich-uong-ngay)"
                    className="rounded-lg border border-black/15 bg-paper px-2.5 py-1.5 font-mono text-xs"
                  />
                  <input
                    type="text"
                    value={manualCaption}
                    onChange={(e) => setManualCaption(e.target.value)}
                    placeholder="Chú thích hiển thị dưới sơ đồ…"
                    className="rounded-lg border border-black/15 bg-paper px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={manualFormat}
                    onChange={(e) => setManualFormat(e.target.value as "png" | "svg")}
                    aria-label="Định dạng sơ đồ"
                    className="rounded-lg border border-black/15 bg-paper px-2 py-1.5 text-xs font-semibold"
                  >
                    <option value="png">PNG</option>
                    <option value="svg">SVG</option>
                  </select>
                  <button
                    type="button"
                    onClick={insertManualShortcode}
                    className="rounded-lg bg-deep px-3 py-1.5 text-xs font-bold text-white transition hover:brightness-110"
                  >
                    + Chèn vào bài
                  </button>
                </div>
                {manualErr && <p className="text-[11px] font-semibold text-[#a23b1c]">{manualErr}</p>}
              </div>
            ) : diagrams.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/15 bg-white p-4 text-xs text-soft">
                <p>
                  Chưa có sơ đồ nào thuộc dự án <b className="text-deep">bo3dinhduong</b> trên mermaid.duyvo.win.
                </p>
                <p className="mt-1">
                  Hãy bấm <b>Tạo sơ đồ từ bài viết</b> hoặc mở{" "}
                  <a
                    href={MERMAID_EDITOR_BASE}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-leaf underline"
                  >
                    mermaid.duyvo.win ↗
                  </a>{" "}
                  (dùng chế độ 3 visual ideas để tạo AntV Infographic hoặc Mermaid), chọn project <b>bo3dinhduong</b> rồi bấm <b>Làm mới</b>.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-1 text-xs">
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
                        onClick={() => setEngineFilter(k)}
                        className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                          engineFilter === k
                            ? "bg-deep text-white"
                            : "border border-black/10 bg-white text-soft hover:text-deep"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Lọc theo tên hoặc slug…"
                    className="w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs sm:w-52"
                  />
                </div>

                {filtered.length === 0 ? (
                  <p className="text-xs text-soft">Không có sơ đồ khớp từ khoá lọc.</p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {filtered.map((d) => {
                      const isCurrentCover = currentCoverUrl.trim() === d.ogUrl;
                      const updatedLabel = formatDateVi(d.updatedAt);
                      return (
                        <div
                          key={d.slug}
                          className="flex flex-col justify-between gap-2.5 rounded-xl border border-black/10 bg-white p-3"
                        >
                          <div className="flex items-start gap-2.5">
                            {d.hasPng ? (
                              <img
                                src={d.embedUrl}
                                alt={d.title}
                                loading="lazy"
                                className="h-16 w-24 shrink-0 rounded-lg border border-black/10 bg-paper object-contain p-0.5"
                              />
                            ) : (
                              <div className="grid h-16 w-24 shrink-0 place-items-center rounded-lg border border-dashed border-black/15 bg-paper text-[11px] text-soft">
                                Chưa có PNG
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-2 text-xs font-extrabold leading-snug text-deep">
                                {d.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-soft">
                                <span className="font-semibold text-leaf">
                                  {d.engine === "infographic" ? "Infographic" : "Mermaid"}
                                </span>
                                {d.diagramType ? ` · ${d.diagramType}` : ""}
                                <span className="tabular-nums"> · v{d.version}</span>
                                {updatedLabel ? ` · ${updatedLabel}` : ""}
                              </p>
                              <p className="mt-0.5 truncate font-mono text-[10px] text-soft/80">
                                {d.slug}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => onInsertShortcode(buildDiagramShortcode(d.slug, d.title))}
                              className="rounded-lg bg-deep px-2.5 py-1 font-bold text-white transition hover:brightness-110"
                            >
                              + Chèn vào bài
                            </button>
                            {onUseAsCover && (
                              <button
                                type="button"
                                onClick={() => onUseAsCover(d.ogUrl, d.title)}
                                className={`rounded-lg border px-2 py-1 font-semibold transition ${
                                  isCurrentCover
                                    ? "border-leaf bg-panel text-leaf"
                                    : "border-black/15 bg-paper text-deep hover:border-leaf"
                                }`}
                              >
                                {isCurrentCover ? "Đang làm ảnh OG" : "Làm ảnh OG"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void copyCode(d.slug, d.title)}
                              className="rounded-lg border border-black/15 bg-paper px-2 py-1 font-semibold text-deep"
                            >
                              {copiedSlug === d.slug ? "Đã chép" : "Chép mã"}
                            </button>
                            <a
                              href={d.editUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-auto font-semibold text-leaf underline"
                            >
                              Sửa ↗
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )
          ) : (
            /* KHUNG AI VẼ SƠ ĐỒ TRỰC TIẾP QUA MERMAID_SVC.generateDiagram */
            <div className="space-y-3 rounded-xl border border-black/10 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-deep">
                    Sinh sơ đồ Mermaid tiếng Việt bằng AI
                  </p>
                  <p className="text-[11px] text-soft">
                    Hệ thống ưu tiên MERMAID_SVC và tự động dự phòng qua Gemini / Workers AI nội bộ. Sau khi sinh mã, bấm mở thẳng sang mermaid.duyvo.win để xem hình và lưu vào dự án <b>bo3dinhduong</b>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fillFromArticle}
                  className="shrink-0 rounded-lg border border-leaf/30 bg-panel px-2.5 py-1.5 text-xs font-bold text-leaf hover:bg-leaf/15"
                >
                  Lấy từ bài đang soạn
                </button>
              </div>

              <textarea
                rows={4}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Dán đoạn nội dung hoặc quy trình cần tóm tắt thành sơ đồ (ví dụ: lịch uống Bộ 3 sáng – trưa – tối, các bước kiểm nghiệm tảo)…"
                className="w-full rounded-xl border border-black/15 bg-paper px-3 py-2 text-xs leading-relaxed text-ink focus:border-deep focus:outline-none"
              />

              <div className="grid gap-2 sm:grid-cols-3">
                <label className="text-[11px] font-bold text-deep">
                  Kiểu sơ đồ
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as DiagramKindOption)}
                    className="mt-1 w-full rounded-lg border border-black/15 bg-paper px-2.5 py-1.5 text-xs font-normal"
                  >
                    <option value="auto">AI tự chọn phù hợp</option>
                    <option value="flowchart">Lưu đồ (Flowchart)</option>
                    <option value="mindmap">Sơ đồ tư duy (Mindmap)</option>
                    <option value="timeline">Dòng thời gian (Timeline)</option>
                    <option value="sequence">Trình tự tương tác (Sequence)</option>
                  </select>
                </label>
                <label className="text-[11px] font-bold text-deep">
                  Hướng bố cục
                  <select
                    value={direction}
                    onChange={(e) => setDirection(e.target.value as DiagramDirectionOption)}
                    className="mt-1 w-full rounded-lg border border-black/15 bg-paper px-2.5 py-1.5 text-xs font-normal"
                  >
                    <option value="TD">Trên xuống (TD · hợp điện thoại)</option>
                    <option value="LR">Trái sang phải (LR · hợp ngang)</option>
                  </select>
                </label>
                <label className="text-[11px] font-bold text-deep">
                  Mức độ chi tiết
                  <select
                    value={detail}
                    onChange={(e) => setDetail(e.target.value as DiagramDetailOption)}
                    className="mt-1 w-full rounded-lg border border-black/15 bg-paper px-2.5 py-1.5 text-xs font-normal"
                  >
                    <option value="compact">Gọn nhẹ (dễ đọc nhanh)</option>
                    <option value="normal">Cân bằng (khuyên dùng)</option>
                    <option value="detailed">Chi tiết đầy đủ</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerate()}
                  className="rounded-lg bg-deep px-4 py-2 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                >
                  {generating ? "Đang gọi AI sinh sơ đồ…" : "Tạo mã sơ đồ ngay"}
                </button>
                <span className="text-[11px] text-soft">
                  Tự động ưu tiên MERMAID_SVC → Gemini → Workers AI.
                </span>
              </div>

              {aiError && (
                <p className="rounded-lg border border-[#d9822b]/40 bg-[#fff1ec] px-3 py-2 text-xs text-[#a23b1c]">
                  {aiError}
                </p>
              )}

              {generated && (
                <div className="space-y-2.5 rounded-xl border border-leaf/25 bg-panel/45 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-deep">
                      Mã Mermaid đã sinh sẵn
                      {generated.provider && (
                        <span className="ml-2 font-semibold text-leaf">
                          · {PROVIDER_LABELS[generated.provider] ?? generated.provider}
                        </span>
                      )}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => void copyGeneratedMermaid()}
                        className="rounded-lg border border-black/15 bg-white px-2.5 py-1 font-semibold text-deep"
                      >
                        {copiedCode ? "Đã chép mã" : "Chép mã"}
                      </button>
                      <a
                        href={generated.editorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-leaf px-3 py-1 font-bold text-white transition hover:brightness-110"
                      >
                        Mở ngay trong mermaid.duyvo.win ↗
                      </a>
                    </div>
                  </div>
                  <pre className="max-h-52 overflow-auto rounded-lg border border-black/10 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-ink">
                    {generated.code}
                  </pre>

                  {onRepairDiagram && (
                    <div className="flex flex-col gap-1.5 sm:flex-row">
                      <input
                        type="text"
                        value={repairHint}
                        onChange={(e) => setRepairHint(e.target.value)}
                        placeholder="Ghi chú sửa nhanh (ví dụ: rút gọn chữ trong các ô, đổi hướng ngang)…"
                        className="flex-1 rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={repairing}
                        onClick={() => void handleRepair()}
                        className="shrink-0 rounded-lg border border-deep/25 bg-white px-3 py-1.5 text-xs font-bold text-deep hover:bg-panel disabled:opacity-50"
                      >
                        {repairing ? "Đang chỉnh…" : "Nhờ AI tinh chỉnh"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
