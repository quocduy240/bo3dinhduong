import { z } from "zod";
import type { AiDraft, AiWriter, RewriteInput, RewriteResult, StudyCandidate } from "../application/ports";

const draftSchema = z.object({
  summaryVi: z.string().min(20).max(600),
  relatedArticleSlug: z.string().max(96).nullable(),
  updateParagraphVi: z.string().min(20).max(900),
});

const rewriteSchema = z.object({
  summaryVi: z.string().min(20).max(600),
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

export function buildRewritePrompt(input: RewriteInput): string {
  return `Bạn là biên tập viên khoa học dinh dưỡng tiếng Việt cực kỳ chuẩn mực về tuân thủ quy định thực phẩm bổ sung.
Hãy viết lại 2 đoạn dưới đây cho trung tính khoa học, dễ hiểu, loại bỏ toàn bộ từ ngữ vi phạm:
- CẤM tuyệt đối: chữa bệnh, chữa khỏi, điều trị, phòng bệnh, phòng ngừa bệnh, khỏi bệnh, thay thế thuốc, đặc trị, thần dược, 100%, cam kết.
- CẤM nhắc tên thương hiệu/sản phẩm/cửa hàng (Micro Ingredients, Purely Inspired, Organic Greens, Thực Dưỡng Phúc Thọ); chỉ gọi theo tên thành phần khoa học (spirulina, chlorella, cỏ lúa mì, rau xanh hữu cơ, lợi khuẩn).
- Giữ nguyên thông tin cốt lõi của nghiên cứu (${input.title}, ${input.venue}, ${input.year}) và nhắc giới hạn ("cần thêm nghiên cứu lâm sàng dài hạn").
${input.flags.length ? `- Các lỗi tuân thủ cần xử lý: ${input.flags.join("; ")}` : ""}
${input.instruction?.trim() ? `- Yêu cầu thêm của biên tập viên: ${input.instruction.trim()}` : ""}
Trả về JSON đúng dạng: {"summaryVi": "≤ 2 câu (20-600 ký tự)", "updateParagraphVi": "đoạn 2-4 câu (20-900 ký tự)"}
---
Tóm tắt hiện tại: ${input.summaryVi}
Đoạn cập nhật hiện tại: ${input.updateParagraphVi}`;
}

const stripFence = (text: string) => text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
const parseDraft = (text: string): AiDraft => draftSchema.parse(JSON.parse(stripFence(text)));
const parseRewrite = (text: string) => rewriteSchema.parse(JSON.parse(stripFence(text)));

/** Bộ trung tính hoá cục bộ khi chưa cấu hình khoá AI: thay thế từ vi phạm bằng ngôn ngữ khoa học an toàn. */
export function neutralizeComplianceText(text: string): string {
  const replacements: [RegExp, string][] = [
    [/chữa\s*khỏi|chữa\s*bệnh|đặc\s*trị/gi, "hỗ trợ cải thiện chỉ số sinh học"],
    [/điều\s*trị/gi, "hỗ trợ theo dõi cùng chế độ dinh dưỡng"],
    [/phòng\s*ngừa\s*bệnh|phòng\s*bệnh/gi, "hỗ trợ duy trì sức khoẻ nền"],
    [/khỏi\s*bệnh/gi, "ghi nhận thay đổi tích cực trong nhóm nghiên cứu"],
    [/thay\s*thế\s*thuốc/gi, "bổ sung dinh dưỡng song song tư vấn bác sĩ"],
    [/thần\s*dược/gi, "thực phẩm bổ sung giàu vi chất"],
    [/cam\s*kết/gi, "ghi nhận xu hướng"],
    [/100%/g, "tỷ lệ cao trong nhóm thử nghiệm"],
    [/micro\s+ingredients/gi, "nguyên liệu tảo/cỏ lúa mì"],
    [/purely\s+inspired/gi, "hỗn hợp rau xanh thực vật"],
    [/organic\s+greens/gi, "bột rau xanh hữu cơ"],
    [/thực\s+dưỡng\s+phúc\s+thọ/gi, "nguồn tài liệu tham khảo"],
  ];
  let out = text;
  for (const [pattern, replacement] of replacements) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

/** Gemini (gói miễn phí). Model cấu hình qua biến GEMINI_MODEL, mặc định alias "gemini-flash-latest". */
export class GeminiWriter implements AiWriter {
  constructor(private readonly apiKey: string, private readonly model = "gemini-flash-latest") {}

  private async invokeJson(prompt: string): Promise<string> {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}`);
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return j.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  }

  async draft(s: StudyCandidate, slugs: string[]) {
    return parseDraft(await this.invokeJson(buildPrompt(s, slugs)));
  }

  async rewrite(input: RewriteInput): Promise<RewriteResult> {
    const parsed = parseRewrite(await this.invokeJson(buildRewritePrompt(input)));
    return { ...parsed, usedAi: true };
  }
}

/** Workers AI của Cloudflare (gói miễn phí hằng ngày), dùng khi Gemini lỗi hoặc hết hạn mức. */
export class WorkersAiWriter implements AiWriter {
  constructor(private readonly ai: Ai, private readonly model: string) {}

  private async invoke(prompt: string): Promise<string> {
    const out = (await this.ai.run(this.model as Parameters<Ai["run"]>[0], {
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    } as never)) as { response?: string };
    return out.response ?? "";
  }

  async draft(s: StudyCandidate, slugs: string[]) {
    return parseDraft(await this.invoke(buildPrompt(s, slugs)));
  }

  async rewrite(input: RewriteInput): Promise<RewriteResult> {
    const parsed = parseRewrite(await this.invoke(buildRewritePrompt(input)));
    return { ...parsed, usedAi: true };
  }
}

/** Thử lần lượt từng nguồn AI; nguồn đầu lỗi thì chuyển sang nguồn sau. */
export class FallbackWriter implements AiWriter {
  constructor(private readonly writers: AiWriter[]) {}

  async draft(s: StudyCandidate, slugs: string[]) {
    let last: unknown = new Error("Chưa cấu hình AI (GEMINI_API_KEY hoặc binding AI)");
    for (const w of this.writers) {
      try {
        return await w.draft(s, slugs);
      } catch (e) {
        last = e;
      }
    }
    throw last;
  }

  async rewrite(input: RewriteInput): Promise<RewriteResult> {
    for (const w of this.writers) {
      if (typeof w.rewrite !== "function") continue;
      try {
        return await w.rewrite(input);
      } catch {
        /* chuyển sang nguồn tiếp theo */
      }
    }
    return {
      summaryVi: neutralizeComplianceText(input.summaryVi),
      updateParagraphVi: neutralizeComplianceText(input.updateParagraphVi),
      usedAi: false,
    };
  }
}
