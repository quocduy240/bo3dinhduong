/** Làm sạch HTML trước khi hiển thị bản xem trước trong /admin (chặn script, handler nội tuyến và URL nguy hiểm). */
export function sanitizePreviewHtml(html: string): string {
  return html
    .replace(/<(script|iframe|object|embed|meta|base|link)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|iframe|object|embed|meta|base|link)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src|xlink:href)\s*=\s*(['"])\s*(?:javascript:|vbscript:|data:text\/html)/gi, " $1=$2#")
    .replace(/\s(href|src|xlink:href)\s*=\s*(?:javascript:|vbscript:|data:text\/html)[^\s>]*/gi, ' $1="#"');
}

export function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
