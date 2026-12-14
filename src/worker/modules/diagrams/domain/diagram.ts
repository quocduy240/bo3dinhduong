import {
  MERMAID_EDITOR_BASE,
  MERMAID_PROJECT_KEY,
  type AdminDiagramDto,
  type DiagramAssetFormat,
  type DiagramEngineKind,
  type PublicDiagramDto,
  type RpcDiagramSummary,
} from "@shared/mermaidRpc";
import { isValidDiagramSlug } from "@shared/diagramShortcode";

export const DIAGRAM_OG_FILE_RE = /^([a-z0-9-]+)\.og\.png$/;
export const DIAGRAM_FILE_RE = /^([a-z0-9-]+)\.(png|svg)$/;
export const DIAGRAM_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=86400";
export const SVG_SANDBOX_CSP = "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:";

export interface ParsedDiagramFile {
  slug: string;
  format: DiagramAssetFormat;
}

/** Xác thực tên tệp :file trên /diagrams/:file — hỗ trợ .png, .svg và .og.png (1200x630). */
export function parseDiagramFile(file: string): ParsedDiagramFile | null {
  if (!file || file.length > 132) return null;
  const ogMatch = DIAGRAM_OG_FILE_RE.exec(file);
  if (ogMatch) {
    const slug = ogMatch[1]!;
    if (!isValidDiagramSlug(slug)) return null;
    return { slug, format: "og" };
  }
  const m = DIAGRAM_FILE_RE.exec(file);
  if (!m) return null;
  const slug = m[1]!;
  const format = m[2] as "png" | "svg";
  if (!isValidDiagramSlug(slug)) return null;
  return { slug, format };
}

/** Chuẩn hoá Content-Type an toàn theo đúng định dạng yêu cầu, không bao giờ trả text/html từ upstream. */
export function resolveDiagramContentType(format: DiagramAssetFormat, raw?: string): string {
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

/** Chuẩn hoá thời gian cập nhật từ epoch ms (Mermaid-Live_Editor) hoặc chuỗi ISO. */
export function normalizeUpdatedAt(raw: number | string | undefined): string {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const ms = raw < 1e12 ? raw * 1000 : raw;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (typeof raw === "string" && raw.trim()) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date(0).toISOString();
}

/** Phân biệt AntV Infographic (chỉ lưu PNG + OG) với sơ đồ Mermaid (có SVG/PNG). */
export function detectDiagramEngine(d: RpcDiagramSummary): DiagramEngineKind {
  const dt = (d.diagramType ?? "").toLowerCase();
  if (dt.includes("infographic")) return "infographic";
  if (d.hasPng && !d.hasSvg) return "infographic";
  return "mermaid";
}

/** Chuẩn hoá bản ghi công khai từ RPC MermaidService. */
export function toPublicDiagramDto(d: RpcDiagramSummary): PublicDiagramDto | null {
  if (!isValidDiagramSlug(d.slug)) return null;
  const projectKey = (d.projectKey ?? d.project ?? MERMAID_PROJECT_KEY).trim() || MERMAID_PROJECT_KEY;
  return {
    slug: d.slug,
    title: d.title.trim() || d.slug,
    projectKey,
    ...(d.diagramType ? { diagramType: d.diagramType } : {}),
    engine: detectDiagramEngine(d),
    rough: Boolean(d.rough),
    version: typeof d.version === "number" && Number.isFinite(d.version) ? d.version : 1,
    hasPng: Boolean(d.hasPng),
    hasSvg: Boolean(d.hasSvg),
    updatedAt: normalizeUpdatedAt(d.updatedAt),
    embedUrl: `/diagrams/${d.slug}.png`,
    svgUrl: d.hasSvg ? `/diagrams/${d.slug}.svg` : null,
    ogUrl: `/diagrams/${d.slug}.og.png`,
  };
}

/** Gắn thêm đường dẫn sửa trên mermaid.duyvo.win cho /admin. */
export function toAdminDiagramDto(d: RpcDiagramSummary): AdminDiagramDto | null {
  const pub = toPublicDiagramDto(d);
  if (!pub) return null;
  return {
    ...pub,
    editUrl: `${MERMAID_EDITOR_BASE}/s/${pub.slug}`,
  };
}
