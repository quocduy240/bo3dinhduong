// src/shared/videoChapters.ts
/**
 * Chuyển nội dung chữ do quản trị nhập (dán từ mô tả YouTube) thành mốc thời gian và bản mở rộng.
 * Hàm thuần, dùng chung cho /admin (xem trước) và trang /tai-tro.
 */
export interface ChapterPoint { text: string; time?: string; seconds?: number }
export interface VideoChapter { seconds: number; time: string; label: string; detail: string; points: ChapterPoint[] }
export interface ExpandedSection { heading: string; paragraphs: string[] }

/** "6:00", "06:00", "1:02:03" → giây; sai định dạng → null. */
export function timeToSeconds(t: string): number | null {
  const m = /^(?:(\d{1,2}):)?([0-5]?\d):([0-5]\d)$/.exec(t.trim());
  if (!m) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/**
 * Mỗi dòng: "06:00 Nhãn mốc" hoặc "06:00 | Nhãn mốc | Tóm tắt một dòng".
 * Dòng bắt đầu bằng "-" ngay sau một mốc là một ý chi tiết; ý mở đầu bằng "03:12 ..." thành mốc phụ bấm được.
 * Dòng thường khác được nối vào phần tóm tắt.
 */
export function parseChapters(text: string): VideoChapter[] {
  const out: VideoChapter[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^[-•]\s*/.test(line);
    const m = bullet ? null : /^(\d{1,2}(?::\d{1,2}){1,2})\s*(?:[|\-–—:]\s*)?(.*)$/.exec(line);
    const seconds = m ? timeToSeconds(m[1]!) : null;
    if (m && seconds !== null) {
      const [label = "", ...rest] = m[2]!.split("|").map((x) => x.trim());
      out.push({ seconds, time: m[1]!, label, detail: rest.join(" ").trim(), points: [] });
    } else if (out.length) {
      const last = out[out.length - 1]!;
      if (bullet) {
        const body = line.replace(/^[-•]\s*/, "");
        const t = /^(\d{1,2}(?::\d{1,2}){1,2})\s+(.+)$/.exec(body);
        const sec = t ? timeToSeconds(t[1]!) : null;
        last.points.push(t && sec !== null ? { time: t[1]!, seconds: sec, text: t[2]! } : { text: body });
      } else {
        last.detail = `${last.detail} ${line}`.trim();
      }
    }
  }
  return out.filter((c) => c.label).sort((a, b) => a.seconds - b.seconds);
}

/** "## Tiêu đề" mở một mục; các đoạn cách nhau bằng dòng trống. */
export function parseExpanded(text: string): ExpandedSection[] {
  const sections: ExpandedSection[] = [];
  let cur: ExpandedSection | null = null;
  let buf: string[] = [];
  const flush = () => { if (buf.length) { (cur ??= pushNew("")).paragraphs.push(buf.join(" ")); buf = []; } };
  const pushNew = (heading: string) => { const s = { heading, paragraphs: [] }; sections.push(s); return s; };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("## ")) { flush(); cur = pushNew(line.slice(3).trim()); }
    else if (!line) flush();
    else buf.push(line);
  }
  flush();
  return sections.filter((s) => s.heading || s.paragraphs.length);
}

/** Lấy mã video 11 ký tự từ link youtu.be, youtube.com/watch, /embed, /shorts hoặc chính mã. */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = /(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/.exec(s);
  return m ? m[1]! : null;
}
