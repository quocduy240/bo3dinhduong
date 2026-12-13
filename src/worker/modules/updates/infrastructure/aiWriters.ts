import { z } from "zod";
import type { AiDraft, AiWriter, StudyCandidate } from "../application/ports";

const draftSchema = z.object({
  summaryVi: z.string().min(20).max(600),
  relatedArticleSlug: z.string().max(96).nullable(),
  updateParagraphVi: z.string().min(20).max(900),
});

/** Prompt cố định, ràng buộc chặt: AI chỉ dịch/tóm tắt trung thực, không quảng cáo. */
export function buildPrompt(s: StudyCandidate, slugs: string[]): string {
  return `Bạn là biên tập viên khoa học dinh dưỡng viết tiếng Việt cho người đọc phổ thông.
Tóm tắt TRUNG THỰC nghiên cứu dưới đây. Quy tắc bắt buộc:
- Chỉ nói về THÀNH PHẦN (ví dụ spirulina, chlorella, cỏ lúa mì, lợi khuẩn), không nhắc tên sản phẩm, thương hiệu, cửa hàng.
- Không dùng các từ: chữa bệnh, điều trị, phòng bệnh, khỏi bệnh, thay thế thuốc, cam kết.
- Nêu rõ loại nghiên cứu, cỡ mẫu (nếu có), kết quả chính và giới hạn (ví dụ "cần thêm nghiên cứu").
- Không suy diễn ngoài bản tóm tắt.
Trả về JSON đúng dạng: {"summaryVi": "≤ 2 câu", "relatedArticleSlug": "một slug trong danh sách hoặc null", "updateParagraphVi": "đoạn 2–4 câu để chèn vào bài, mở đầu bằng 'Nghiên cứu mới (năm):'"}
Danh sách slug bài viết: ${slugs.join(", ")}
---
Tiêu đề: ${s.title}
Tạp chí: ${s.journal} (${s.year}); loại: ${s.pubTypes.join(", ")}
Tóm tắt: ${s.abstract}`;
}

const parse = (text: string): AiDraft => draftSchema.parse(JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")));

/** Gemini (gói miễn phí). Model cấu hình qua biến GEMINI_MODEL, mặc định alias "gemini-flash-latest". */
export class GeminiWriter implements AiWriter {
  constructor(private readonly apiKey: string, private readonly model = "gemini-flash-latest") {}
  async draft(s: StudyCandidate, slugs: string[]) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: buildPrompt(s, slugs) }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}`);
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return parse(j.candidates?.[0]?.content?.parts?.[0]?.text ?? "");
  }
}

/** Workers AI của Cloudflare (gói miễn phí hằng ngày), dùng khi Gemini lỗi hoặc hết hạn mức. */
export class WorkersAiWriter implements AiWriter {
  constructor(private readonly ai: Ai, private readonly model: string) {}
  async draft(s: StudyCandidate, slugs: string[]) {
    const out = (await this.ai.run(this.model as Parameters<Ai["run"]>[0], {
      messages: [{ role: "user", content: buildPrompt(s, slugs) }], temperature: 0.2,
    } as never)) as { response?: string };
    return parse(out.response ?? "");
  }
}

/** Thử lần lượt từng nguồn AI; nguồn đầu lỗi thì chuyển sang nguồn sau. */
export class FallbackWriter implements AiWriter {
  constructor(private readonly writers: AiWriter[]) {}
  async draft(s: StudyCandidate, slugs: string[]) {
    let last: unknown = new Error("Chưa cấu hình AI (GEMINI_API_KEY hoặc binding AI)");
    for (const w of this.writers) {
      try { return await w.draft(s, slugs); } catch (e) { last = e; }
    }
    throw last;
  }
}
