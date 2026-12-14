const SAFE_MEDIA_KEY_RE = /^[\w\-/]+\.(jpe?g|png|webp|avif|svg)$/i;
const NEGOTIABLE_RE = /\.(jpe?g|png)$/i;

/** Kiểm tra đường dẫn tệp media hợp lệ, chặn path traversal (..) và định dạng lạ. */
export function parseMediaKey(rawKey: string): string | null {
  if (!rawKey || rawKey.length > 240 || rawKey.startsWith("/") || rawKey.includes("..")) {
    return null;
  }
  return SAFE_MEDIA_KEY_RE.test(rawKey) ? rawKey : null;
}

/** Kiểm tra trình duyệt có hỗ trợ WebP qua header Accept hay không. */
export function acceptsWebp(acceptHeader: string | null | undefined): boolean {
  return Boolean(acceptHeader && /\bimage\/webp\b/i.test(acceptHeader));
}

/** Trả đường dẫn bản .webp tương ứng cho ảnh JPG/PNG, hoặc null nếu đã là WebP/AVIF/SVG. */
export function webpSiblingKey(key: string): string | null {
  return NEGOTIABLE_RE.test(key) ? key.replace(NEGOTIABLE_RE, ".webp") : null;
}

/** Tạo khoá cache tách biệt giữa bản WebP và bản gốc để tránh trộn định dạng ở Edge Cache. */
export function buildMediaCacheKey(reqUrl: string, wantWebp: boolean): Request {
  const url = new URL(reqUrl);
  url.search = wantWebp ? "?__fmt=webp" : "?__fmt=orig";
  return new Request(url.toString(), { method: "GET" });
}
