import type { Topic } from "@shared/contracts";
import { normalizeVi } from "@shared/text";

export interface TaggerConfig { tao: string[]; co: string[]; greens: string[]; blockNearProduct: string[] }

export interface TagResult { topic: Topic; isBo3: boolean; nearProductAllowed: boolean; startSeconds: number }

const has = (hay: string, words: string[]) => words.some((w) => hay.includes(normalizeVi(w)));

/** Gắn chủ đề cho video dựa trên tiêu đề + mô tả. Quy tắc thuần, kiểm thử được, không phụ thuộc hạ tầng. */
export function tagVideo(title: string, description: string, cfg: TaggerConfig): TagResult {
  const text = normalizeVi(`${title}\n${description}`);
  const titleN = normalizeVi(title);
  const hits = (["tao", "co", "greens"] as const).filter((k) => has(text, cfg[k]));
  const topic: Topic = hits.length > 1 ? "bo3" : hits[0] ?? "loi-song";
  return {
    topic,
    isBo3: hits.length > 0,
    nearProductAllowed: !has(titleN, cfg.blockNearProduct),
    startSeconds: findStart(description, [...cfg.tao, ...cfg.co, ...cfg.greens]),
  };
}

/** Tìm mốc "mm:ss" hoặc "h:mm:ss" trên cùng dòng với từ khoá sản phẩm trong mô tả video. */
export function findStart(description: string, keywords: string[]): number {
  for (const line of description.split(/\r?\n/)) {
    const m = line.match(/\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/);
    if (m && has(normalizeVi(line), keywords)) {
      return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    }
  }
  return 0;
}
