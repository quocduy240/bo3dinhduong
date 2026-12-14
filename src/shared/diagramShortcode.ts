import type { DiagramFormat } from "./mermaidRpc";

export const DIAGRAM_SLUG_RE = /^[a-z0-9-]+$/;
export const MAX_DIAGRAM_SLUG_LEN = 120;

export interface ParsedDiagramShortcode {
  slug: string;
  caption?: string;
  alt?: string;
  format: DiagramFormat;
}

export function isValidDiagramSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= MAX_DIAGRAM_SLUG_LEN && DIAGRAM_SLUG_RE.test(slug);
}

export function normalizeDiagramFormat(raw?: string): DiagramFormat {
  return raw?.trim().toLowerCase() === "svg" ? "svg" : "png";
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&quot;/gi, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

/** Phân tích danh sách thuộc tính trong shortcode [diagram slug="..." caption="..." alt="..." format="..."]. */
export function parseDiagramShortcodeAttrs(rawAttrs: string): ParsedDiagramShortcode | null {
  const decoded = decodeHtmlEntities(rawAttrs);
  const attrs: Record<string, string> = {};
  const attrRe = /([a-zA-Z]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|“([^”]*)”)/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(decoded)) !== null) {
    const key = m[1]!.toLowerCase();
    const val = (m[2] ?? m[3] ?? m[4] ?? "").trim();
    attrs[key] = val;
  }
  const slug = attrs.slug ?? "";
  if (!isValidDiagramSlug(slug)) return null;
  const format = normalizeDiagramFormat(attrs.format);
  return {
    slug,
    caption: attrs.caption || undefined,
    alt: attrs.alt || undefined,
    format,
  };
}

/** Tạo HTML tĩnh chuẩn SEO (Edge SSR) cho sơ đồ, kèm data-* để React nâng cấp thành <Bo3DiagramFigure />. */
export function renderDiagramFigureHtml(d: ParsedDiagramShortcode): string {
  if (!isValidDiagramSlug(d.slug)) return "";
  const format = normalizeDiagramFormat(d.format);
  const altText = d.alt || d.caption || d.slug;
  const src = `/diagrams/${d.slug}.${format}`;
  const dataAttrs = [
    `data-diagram-slug="${escapeHtml(d.slug)}"`,
    `data-diagram-format="${format}"`,
    d.caption ? `data-diagram-caption="${escapeHtml(d.caption)}"` : "",
    d.alt ? `data-diagram-alt="${escapeHtml(d.alt)}"` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const figcaption = d.caption ? `<figcaption>${escapeHtml(d.caption)}</figcaption>` : "";
  return `<figure class="bo3-diagram" ${dataAttrs}><img src="${src}" alt="${escapeHtml(altText)}" loading="lazy" decoding="async" />${figcaption}</figure>`;
}

/**
 * Biến đổi shortcode [diagram slug="..." caption="..."] thành <figure class="bo3-diagram">
 * Dùng chung cho cả Edge SSR (prerender.ts) và React client (ArticlePage / Admin preview).
 */
export function expandDiagramShortcodes(html: string): string {
  if (!html || !html.includes("[diagram")) return html;
  // Bắt cả trường hợp trình soạn thảo bọc shortcode trong <p>...</p> để không tạo HTML lồng sai (<p><figure>)
  const shortcodeRe =
    /(?:<p(?:\s[^>]*)?>\s*)?\[diagram\s+([^\]]+)\](?:\s*<\/p>)?/gi;
  return html.replace(shortcodeRe, (full, attrs: string) => {
    const parsed = parseDiagramShortcodeAttrs(attrs);
    if (!parsed) return full;
    return renderDiagramFigureHtml(parsed);
  });
}

/** Tạo chuỗi shortcode chuẩn để chèn nhanh trong /admin. */
export function buildDiagramShortcode(slug: string, caption?: string, format: DiagramFormat = "png"): string {
  const safeCaption = caption?.replace(/"/g, "'").trim();
  const parts = [`slug="${slug}"`];
  if (safeCaption) parts.push(`caption="${safeCaption}"`);
  if (format === "svg") parts.push(`format="svg"`);
  return `[diagram ${parts.join(" ")}]`;
}
