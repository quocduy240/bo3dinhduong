import type { EvidenceLevel } from "@shared/contracts";

/** Xếp mức bằng chứng bằng quy tắc thuần, không dùng AI: theo loại nghiên cứu và cỡ mẫu. */
export function classifyEvidence(pubTypes: string[], abstract: string): { kind: string; level: EvidenceLevel } {
  const t = pubTypes.map((p) => p.toLowerCase());
  const n = sampleSize(abstract);
  if (t.some((p) => p.includes("meta-analysis"))) return { kind: "Phân tích gộp", level: "trung-binh" };
  if (t.some((p) => p.includes("systematic review"))) return { kind: "Tổng quan hệ thống", level: "trung-binh" };
  if (t.some((p) => p.includes("randomized controlled trial"))) {
    return { kind: "Thử nghiệm ngẫu nhiên", level: n !== null && n >= 100 ? "trung-binh" : "han-che" };
  }
  if (t.some((p) => p.includes("clinical trial"))) return { kind: "Thử nghiệm lâm sàng", level: "han-che" };
  if (t.some((p) => p.includes("review"))) return { kind: "Tổng quan", level: "han-che" };
  return { kind: "Nghiên cứu khác", level: "rat-han-che" };
}

/** Tìm cỡ mẫu lớn nhất kiểu "n = 120", "120 participants/patients/subjects/adults". */
export function sampleSize(abstract: string): number | null {
  const nums = [
    ...abstract.matchAll(/\bn\s*=\s*(\d{2,6})/gi),
    ...abstract.matchAll(/\b(\d{2,6})\s+(?:participants|patients|subjects|adults|volunteers|individuals|women|men)\b/gi),
  ].map((m) => Number(m[1]));
  return nums.length ? Math.max(...nums) : null;
}
