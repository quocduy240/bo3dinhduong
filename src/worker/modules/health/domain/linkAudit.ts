/** Quy tắc nghiệp vụ thuần cho kiểm tra đường dẫn (chống SSRF) và phát hiện bài cũ quá 12 tháng. */
export const STALE_MONTHS = 12;

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^0\.0\.0\.0$/,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^\[?fe80:/i,
  /^\[?f[cd][0-9a-f]{2}:/i,
];

/** Chỉ cho phép URL http/https công khai, chặn loopback, mạng nội bộ và metadata cloud. */
export function isSafeExternalUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    if (u.username || u.password) return false;
    const host = u.hostname.toLowerCase();
    if (!host || !host.includes(".")) return false;
    if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) return false;
    return true;
  } catch {
    return false;
  }
}

/** Trích xuất mọi URL http/https an toàn từ thuộc tính href trong contentHtml (loại trùng). */
export function extractHttpUrlsFromHtml(html: string): string[] {
  const found = new Set<string>();
  const re = /\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const raw = (m[1] ?? m[2] ?? "").replace(/&amp;/g, "&").trim();
    if (isSafeExternalUrl(raw)) found.add(raw);
  }
  return [...found];
}

export function isHttpStatusOk(status: number): boolean {
  return status >= 200 && status < 400;
}

/** Mốc thời gian lùi đúng 12 tháng tính từ `now` (định dạng SQLite UTC YYYY-MM-DD HH:MM:SS). */
export function staleCutoffSqlite(now = new Date()): string {
  const cutoff = new Date(now.getTime());
  cutoff.setUTCMonth(cutoff.getUTCMonth() - STALE_MONTHS);
  return cutoff.toISOString().slice(0, 19).replace("T", " ");
}

/** Số tháng lịch trọn vẹn kể từ lần cập nhật cuối cùng của bài viết. */
export function monthsSince(updatedAt: string, now = new Date()): number {
  const normalized = updatedAt.includes("T") ? updatedAt : `${updatedAt.replace(" ", "T")}Z`;
  const ts = Date.parse(normalized);
  if (Number.isNaN(ts) || ts >= now.getTime()) return 0;
  const then = new Date(ts);
  let months = (now.getUTCFullYear() - then.getUTCFullYear()) * 12 + (now.getUTCMonth() - then.getUTCMonth());
  if (now.getUTCDate() < then.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

export function isArticleStale(updatedAt: string, now = new Date()): boolean {
  const normalized = updatedAt.includes("T") ? updatedAt : `${updatedAt.replace(" ", "T")}Z`;
  const ts = Date.parse(normalized);
  if (Number.isNaN(ts)) return false;
  const cutoff = new Date(now.getTime());
  cutoff.setUTCMonth(cutoff.getUTCMonth() - STALE_MONTHS);
  return ts <= cutoff.getTime();
}
