import {
  MERMAID_EDITOR_BASE,
  type AdminDiagramDto,
  type DiagramFormat,
  type RpcDiagramSummary,
} from "@shared/mermaidRpc";
import { isValidDiagramSlug } from "@shared/diagramShortcode";

export const DIAGRAM_FILE_RE = /^([a-z0-9-]+)\.(png|svg)$/;
export const DIAGRAM_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=86400";
export const SVG_SANDBOX_CSP = "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:";

export interface ParsedDiagramFile {
  slug: string;
  format: DiagramFormat;
}

/** Xác thực tên tệp :file trên /diagrams/:file — chỉ cho phép slug thường + gạch ngang và đuôi .png hoặc .svg. */
export function parseDiagramFile(file: string): ParsedDiagramFile | null {
  if (!file || file.length > 128) return null;
  const m = DIAGRAM_FILE_RE.exec(file);
  if (!m) return null;
  const slug = m[1]!;
  const format = m[2] as DiagramFormat;
  if (!isValidDiagramSlug(slug)) return null;
  return { slug, format };
}

/** Chuẩn hoá Content-Type an toàn theo đúng định dạng yêu cầu, không bao giờ trả text/html từ upstream. */
export function resolveDiagramContentType(format: DiagramFormat, raw?: string): string {
  const clean = raw?.trim().toLowerCase() ?? "";
  if (format === "svg") {
    return clean.startsWith("image/svg+xml") ? raw!.trim() : "image/svg+xml; charset=utf-8";
  }
  return clean.startsWith("image/png") ? raw!.trim() : "image/png";
}

function normalizeEtag(tag: string): string {
  return tag.trim().replace(/^W\//i, "");
}

/** Kiểm tra header If-None-Match (hỗ trợ danh sách nhiều ETag, weak ETag W/ và "*"). */
export function etagMatches(ifNoneMatch: string | null | undefined, etag: string | undefined): boolean {
  if (!ifNoneMatch || !etag) return false;
  const target = normalizeEtag(etag);
  if (!target) return false;
  return ifNoneMatch
    .split(",")
    .map((part) => part.trim())
    .some((part) => part === "*" || normalizeEtag(part) === target);
}

/** Gắn đường dẫn nhúng cùng tên miền và đường dẫn sửa trên mermaid.duyvo.win cho /admin. */
export function toAdminDiagramDto(d: RpcDiagramSummary): AdminDiagramDto | null {
  if (!isValidDiagramSlug(d.slug)) return null;
  return {
    ...d,
    embedUrl: `/diagrams/${d.slug}.png`,
    editUrl: `${MERMAID_EDITOR_BASE}/s/${d.slug}`,
  };
}
