import { useState } from "react";
import { MERMAID_EDITOR_BASE, type AdminDiagramDto } from "@shared/mermaidRpc";
import { buildDiagramShortcode } from "@shared/diagramShortcode";

interface DiagramPickerPanelProps {
  diagrams: AdminDiagramDto[];
  serviceAvailable: boolean;
  loading: boolean;
  onRefresh: () => void;
  onInsertShortcode: (shortcode: string) => void;
}

/** Khối chọn sơ đồ Mermaid từ dịch vụ nội bộ MERMAID_SVC để chèn nhanh vào bài viết trong /admin. */
export function DiagramPickerPanel({
  diagrams,
  serviceAvailable,
  loading,
  onRefresh,
  onInsertShortcode,
}: DiagramPickerPanelProps) {
  const [open, setOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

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

  return (
    <div className="rounded-2xl border border-[#16452a]/15 bg-paper p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-left text-sm font-bold text-deep"
        >
          <span>{open ? "▾" : "▸"}</span>
          <span>Sơ đồ Mermaid ({diagrams.length})</span>
          {!serviceAvailable && (
            <span className="rounded-full bg-[#fff6ec] px-2 py-0.5 text-[11px] font-semibold text-[#b45a0c]">
              Chưa nối dịch vụ
            </span>
          )}
        </button>
        <div className="flex items-center gap-2 text-xs">
          <a
            href={MERMAID_EDITOR_BASE}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-black/15 bg-white px-2.5 py-1 font-semibold text-deep"
          >
            Mở trình vẽ ↗
          </a>
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="rounded-full border border-black/15 bg-white px-2.5 py-1 font-semibold text-soft disabled:opacity-50"
          >
            {loading ? "Đang tải…" : "Làm mới"}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-3 space-y-2.5 border-t border-black/10 pt-3">
          {!serviceAvailable ? (
            <p className="text-xs text-soft">
              Dịch vụ sơ đồ (MERMAID_SVC) chưa khả dụng ở môi trường hiện tại. Bạn vẫn có thể chèn tay bằng cú pháp{" "}
              <code className="rounded bg-white px-1 py-0.5 text-deep">
                [diagram slug=&quot;ten-so-do&quot; caption=&quot;Mô tả&quot;]
              </code>
              .
            </p>
          ) : diagrams.length === 0 ? (
            <p className="text-xs text-soft">
              Chưa có sơ đồ nào thuộc dự án <b>bo3dinhduong</b> trên mermaid.duyvo.win.
            </p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {diagrams.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-black/10 bg-white p-3"
                >
                  <div className="flex items-start gap-2.5">
                    {d.hasPng ? (
                      <img
                        src={d.embedUrl}
                        alt={d.title}
                        loading="lazy"
                        className="h-14 w-20 shrink-0 rounded-lg border border-black/10 bg-paper object-contain p-0.5"
                      />
                    ) : (
                      <div className="grid h-14 w-20 shrink-0 place-items-center rounded-lg border border-dashed border-black/15 bg-paper text-[11px] text-soft">
                        Chưa có PNG
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-extrabold text-deep">{d.title}</p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-soft">{d.slug}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onInsertShortcode(buildDiagramShortcode(d.slug, d.title))}
                      className="rounded-full bg-deep px-2.5 py-1 font-bold text-white"
                    >
                      + Chèn vào bài
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyCode(d.slug, d.title)}
                      className="rounded-full border border-black/15 bg-paper px-2.5 py-1 font-semibold text-deep"
                    >
                      {copiedSlug === d.slug ? "Đã chép" : "Chép mã"}
                    </button>
                    <a
                      href={d.editUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto font-semibold text-leaf underline"
                    >
                      Sửa sơ đồ ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
