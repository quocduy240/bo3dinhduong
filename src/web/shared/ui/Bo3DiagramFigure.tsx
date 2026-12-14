import { useEffect, useState } from "react";
import { MERMAID_EDITOR_BASE, type DiagramFormat } from "@shared/mermaidRpc";
import { isValidDiagramSlug, normalizeDiagramFormat } from "@shared/diagramShortcode";

export interface Bo3DiagramFigureProps {
  slug: string;
  caption?: string;
  alt?: string;
  format?: DiagramFormat;
  editable?: boolean;
  onZoom?: (src: string, alt: string) => void;
}

/**
 * Hiển thị sơ đồ Mermaid đã xuất thành ảnh tĩnh từ cùng tên miền (/diagrams/:slug.png|svg).
 * Không tải thư viện mermaid vào bundle trình duyệt; lỗi ảnh hiển thị trạng thái dịu nhẹ.
 */
export function Bo3DiagramFigure({
  slug,
  caption,
  alt,
  format = "png",
  editable = false,
  onZoom,
}: Bo3DiagramFigureProps) {
  const safeFormat = normalizeDiagramFormat(format);
  const valid = isValidDiagramSlug(slug);
  const src = valid ? `/diagrams/${slug}.${safeFormat}` : "";
  const altText = alt || caption || slug;
  const editUrl = valid ? `${MERMAID_EDITOR_BASE}/s/${slug}` : "";
  const [failed, setFailed] = useState(!valid);

  useEffect(() => {
    setFailed(!valid);
  }, [src, valid]);

  return (
    <figure className="bo3-diagram my-8 rounded-2xl border border-[#16452a]/15 bg-white p-4 shadow-sm">
      {failed ? (
        <div
          role="status"
          className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-[#16452a]/20 bg-paper px-4 py-8 text-center font-sans"
        >
          <p className="text-sm font-semibold text-deep">Sơ đồ đang được cập nhật</p>
          {caption && <p className="mt-1 text-xs text-soft">{caption}</p>}
        </div>
      ) : (
        <img
          src={src}
          alt={altText}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          onClick={onZoom ? () => onZoom(src, altText) : undefined}
          onKeyDown={
            onZoom
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onZoom(src, altText);
                  }
                }
              : undefined
          }
          tabIndex={onZoom ? 0 : undefined}
          role={onZoom ? "button" : undefined}
          aria-label={onZoom ? `Phóng to sơ đồ: ${altText}` : undefined}
          className={`mx-auto h-auto w-full max-w-4xl rounded-lg${onZoom ? " zoomable cursor-zoom-in" : ""}`}
        />
      )}
      {(caption || (editable && valid)) && (
        <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 font-sans text-sm text-soft">
          <span className={editable ? "text-left" : "mx-auto text-center"}>
            {caption ?? ""}
          </span>
          {editable && valid && (
            <a
              href={editUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#16452a]/20 bg-panel px-3 py-1 text-xs font-bold text-deep no-underline hover:bg-[#16452a] hover:text-white"
            >
              Sửa sơ đồ ↗
            </a>
          )}
        </figcaption>
      )}
    </figure>
  );
}
