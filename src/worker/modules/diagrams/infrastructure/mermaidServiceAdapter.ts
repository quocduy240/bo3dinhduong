import {
  MERMAID_EDITOR_BASE,
  MERMAID_PROJECT_KEY,
  type DiagramAssetFormat,
  type MermaidServiceRpc,
  type RpcGenerateDiagramRequest,
} from "@shared/mermaidRpc";
import type {
  DiagramProviderPort,
  ProviderAiResult,
  ProviderImageFetchResult,
  ProviderListResult,
} from "../application/ports";

const RPC_FAST_TIMEOUT_MS = 4000;
const RPC_AI_TIMEOUT_MS = 15000;

export interface DiagramAiFallbackConfig {
  geminiApiKey?: string;
  geminiModel?: string;
  ai?: Ai;
  workersAiModel?: string;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timeout after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function cleanMermaidCode(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:mermaid)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] ?? "" : trimmed).trim();
  return body.replace(/^mermaid\s*\n/i, "").trim();
}

function escapeNodeText(text: string, maxLen = 58): string {
  const clean = text
    .replace(/[\r\n\t]+/g, " ")
    .replace(/["`<>[\]{}|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1).trim()}…` : clean;
}

/** Tạo sơ đồ Mermaid tiếng Việt có cấu trúc rõ ràng ngay cả khi môi trường chưa cấu hình khoá AI. */
export function buildLocalMermaidDiagram(request: RpcGenerateDiagramRequest): string {
  const dir = request.direction === "LR" ? "LR" : "TD";
  const maxNodes = request.detail === "compact" ? 4 : request.detail === "detailed" ? 8 : 6;
  const rawLines = request.sourceText
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*0-9.)\s]+/, "").trim())
    .filter((l) => l.length >= 6);

  const chunks =
    rawLines.length >= 2
      ? rawLines
      : request.sourceText
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 6);

  const title = escapeNodeText(
    (chunks[0] ?? "Tóm tắt nội dung Bộ 3 dinh dưỡng xanh").replace(/^(Tiêu đề|Tóm tắt|Nội dung chính)\s*:\s*/i, ""),
    52,
  );
  const bodyItems = chunks
    .slice(1)
    .map((c) => c.replace(/^(Tóm tắt|Nội dung chính|Ghi chú bổ sung|Mức bằng chứng)\s*:\s*/i, "").trim())
    .filter((c) => c.length >= 5)
    .slice(0, maxNodes);

  const steps = bodyItems.length > 0 ? bodyItems : [request.sourceText.slice(0, 90)];

  if (request.kind === "mindmap") {
    const branches = steps.map((s) => `    ${escapeNodeText(s, 46)}`).join("\n");
    return `mindmap\n  root((${escapeNodeText(title, 36)}))\n${branches}`;
  }

  if (request.kind === "timeline") {
    const entries = steps
      .map((s, i) => `  Bước ${i + 1} : ${escapeNodeText(s, 52)}`)
      .join("\n");
    return `timeline\n  title ${title}\n${entries}`;
  }

  if (request.kind === "sequence") {
    const lines = [
      "sequenceDiagram",
      "  participant ND as Người đọc",
      "  participant HT as Quy trình Bộ 3",
      ...steps.map((s, i) =>
        i % 2 === 0
          ? `  ND->>HT: ${escapeNodeText(s, 48)}`
          : `  HT-->>ND: ${escapeNodeText(s, 48)}`,
      ),
    ];
    return lines.join("\n");
  }

  const lines = [`flowchart ${dir}`, `  ROOT["${title}"]`];
  steps.forEach((step, idx) => {
    const id = `S${idx + 1}`;
    lines.push(`  ${id}["${escapeNodeText(step, 56)}"]`);
    lines.push(idx === 0 ? `  ROOT --> ${id}` : `  S${idx} --> ${id}`);
  });
  lines.push(`  style ROOT fill:#16452a,color:#ffffff,stroke:#16452a`);
  return lines.join("\n");
}

/** Tinh chỉnh nhanh cú pháp Mermaid khi chạy cục bộ không có khoá AI. */
export function repairLocalMermaidDiagram(code: string, hint: string): string {
  let fixed = cleanMermaidCode(code).replace(/\r\n/g, "\n");
  // Chuẩn hoá mũi tên thường gặp sai cú pháp trong flowchart (kể cả sau nhãn A[...] -> B[...])
  if (/^(?:flowchart|graph)\s/m.test(fixed)) {
    fixed = fixed.replace(/([\w\]})"])\s*->\s*([\w[({"'])/g, "$1 --> $2");
  }
  const lower = hint.toLowerCase();
  if (lower.includes("ngang") || lower.includes(" lr")) {
    fixed = fixed.replace(/^(flowchart|graph)\s+(TD|TB)/m, "$1 LR");
  } else if (lower.includes("dọc") || lower.includes("doc") || lower.includes(" td")) {
    fixed = fixed.replace(/^(flowchart|graph)\s+(LR|RL)/m, "$1 TD");
  }
  return fixed;
}

function buildGeneratePrompt(request: RpcGenerateDiagramRequest): string {
  const kindLabel = request.kind && request.kind !== "auto" ? request.kind : "flowchart";
  const dir = request.direction === "LR" ? "LR" : "TD";
  const detail = request.detail ?? "normal";
  return `Bạn là chuyên gia trực quan hoá kiến thức dinh dưỡng bằng Mermaid.js.
Hãy chuyển nội dung dưới đây thành MỘT sơ đồ Mermaid hợp lệ bằng tiếng Việt (ngôn ngữ: ${request.language ?? "vi"}).

Quy tắc bắt buộc:
- Chỉ trả về mã Mermaid thuần, KHÔNG giải thích, KHÔNG bọc markdown \`\`\`.
- Kiểu sơ đồ: ${kindLabel}${kindLabel === "flowchart" ? ` hướng ${dir}` : ""}.
- Mức chi tiết: ${detail} (compact: 4–5 nút gọn; normal: 5–7 nút cân bằng; detailed: 7–10 nút rõ ràng).
- Dùng văn phong khoa học trung tính, KHÔNG dùng từ ngữ khẳng định chữa/điều trị bệnh.
- Mọi nhãn tiếng Việt trong flowchart phải đặt trong dấu ngoặc kép, ví dụ: A["Nhãn tiếng Việt"]. Tránh ký tự phá cú pháp trong nhãn.

Nội dung nguồn:
${request.sourceText.slice(0, 5000)}`;
}

function buildRepairPrompt(code: string, error: string): string {
  return `Bạn là chuyên gia sửa và tối ưu mã Mermaid.js tiếng Việt.
Hãy sửa hoặc tinh chỉnh mã Mermaid dưới đây theo yêu cầu, đảm bảo cú pháp hợp lệ 100%, gọn rõ và trung tính khoa học.
Chỉ trả về mã Mermaid thuần, KHÔNG giải thích, KHÔNG bọc markdown \`\`\`.

Yêu cầu / Lỗi:
${error.slice(0, 1500)}

Mã Mermaid hiện tại:
${code.slice(0, 12000)}`;
}

/**
 * Adapter gọi Service Binding RPC sang Worker mermaidliveeditor (entrypoint MermaidService).
 * Khi MERMAID_SVC chưa sẵn sàng hoặc đang chạy dev/preview, tự động dự phòng thông minh:
 * - Ảnh: dự phòng sang endpoint công khai https://mermaid.duyvo.win/i/:slug.:ext khi RPC lỗi.
 * - AI vẽ/sửa sơ đồ: MERMAID_SVC → Gemini API (GEMINI_API_KEY) → Workers AI (env.AI) → Trình tạo mẫu tiếng Việt.
 */
export class MermaidServiceAdapter implements DiagramProviderPort {
  constructor(
    private readonly svc?: MermaidServiceRpc,
    private readonly aiConfig?: DiagramAiFallbackConfig,
  ) {}

  private async fetchPublicImage(slug: string, ext: string): Promise<ProviderImageFetchResult> {
    try {
      const upstream = await fetch(`${MERMAID_EDITOR_BASE}/i/${encodeURIComponent(slug)}.${ext}`, {
        headers: { Accept: ext === "svg" ? "image/svg+xml" : "image/png" },
        signal: AbortSignal.timeout(RPC_FAST_TIMEOUT_MS),
      });
      if (upstream.status === 404) {
        return { available: true, image: { found: false } };
      }
      if (upstream.ok) {
        const bytes = await upstream.arrayBuffer();
        const contentType = upstream.headers.get("Content-Type") ?? (ext === "svg" ? "image/svg+xml" : "image/png");
        const etag = upstream.headers.get("ETag") ?? undefined;
        return {
          available: true,
          image: { found: true, bytes, contentType, etag },
        };
      }
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          module: "diagrams",
          op: "fetchPublicImage",
          slug,
          ext,
          message: String(err),
        }),
      );
    }
    return { available: false };
  }

  private async callFallbackAi(prompt: string): Promise<{ code: string; provider: "gemini" | "workers_ai" } | null> {
    if (this.aiConfig?.geminiApiKey) {
      try {
        const model = this.aiConfig.geminiModel || "gemini-flash-latest";
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": this.aiConfig.geminiApiKey,
            },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.25 },
            }),
            signal: AbortSignal.timeout(RPC_AI_TIMEOUT_MS),
          },
        );
        if (res.ok) {
          const j = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const code = cleanMermaidCode(j.candidates?.[0]?.content?.parts?.[0]?.text ?? "");
          if (code) return { code, provider: "gemini" };
        }
      } catch (err) {
        console.warn(JSON.stringify({ level: "warn", module: "diagrams", op: "geminiFallback", message: String(err) }));
      }
    }

    if (this.aiConfig?.ai) {
      try {
        const model = this.aiConfig.workersAiModel || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
        const out = (await withTimeout(
          this.aiConfig.ai.run(model as Parameters<Ai["run"]>[0], {
            messages: [{ role: "user", content: prompt }],
            temperature: 0.25,
          } as never) as Promise<{ response?: string }>,
          RPC_AI_TIMEOUT_MS,
          "workersAiDiagram",
        )) as { response?: string };
        const code = cleanMermaidCode(out?.response ?? "");
        if (code) return { code, provider: "workers_ai" };
      } catch (err) {
        console.warn(JSON.stringify({ level: "warn", module: "diagrams", op: "workersAiFallback", message: String(err) }));
      }
    }

    return null;
  }

  async getDiagramImage(slug: string, format: DiagramAssetFormat): Promise<ProviderImageFetchResult> {
    if (format === "og") {
      return this.fetchOgImageWithFallback(slug);
    }
    if (!this.svc) {
      return { available: false };
    }
    try {
      const image = await withTimeout(
        this.svc.getDiagramImage(slug, format),
        RPC_FAST_TIMEOUT_MS,
        "getDiagramImage",
      );
      return { available: true, image };
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          module: "diagrams",
          op: "getDiagramImage",
          slug,
          format,
          message: String(err),
        }),
      );
      // Nếu binding tồn tại nhưng RPC gặp sự cố, dự phòng sang endpoint ảnh công khai mermaid.duyvo.win/i/:slug.:ext
      return this.fetchPublicImage(slug, format);
    }
  }

  /**
   * Ảnh OG 1200x630 (/i/:slug.og.png) từ mermaid.duyvo.win; nếu sơ đồ cũ chưa có ảnh OG
   * sẽ tự động dự phòng sang ảnh PNG chính qua Service Binding MERMAID_SVC.
   */
  private async fetchOgImageWithFallback(slug: string): Promise<ProviderImageFetchResult> {
    const ogRes = await this.fetchPublicImage(slug, "og.png");
    if (ogRes.available && ogRes.image.found) {
      return ogRes;
    }

    // Dự phòng sang PNG gốc qua RPC nếu chưa có ảnh OG riêng
    if (!this.svc) {
      return { available: false };
    }
    try {
      const fallback = await withTimeout(
        this.svc.getDiagramImage(slug, "png"),
        RPC_FAST_TIMEOUT_MS,
        "getDiagramImageFallback",
      );
      return { available: true, image: fallback };
    } catch {
      return this.fetchPublicImage(slug, "png");
    }
  }

  async listDiagrams(projectKey: string): Promise<ProviderListResult> {
    if (!this.svc) {
      return { available: false, items: [] };
    }
    try {
      const items = await withTimeout(
        this.svc.listDiagrams(projectKey),
        RPC_FAST_TIMEOUT_MS,
        "listDiagrams",
      );
      return { available: true, items: Array.isArray(items) ? items : [] };
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          module: "diagrams",
          op: "listDiagrams",
          projectKey,
          message: String(err),
        }),
      );
      return { available: false, items: [] };
    }
  }

  async generateDiagram(
    request: RpcGenerateDiagramRequest,
    callerId = MERMAID_PROJECT_KEY,
  ): Promise<ProviderAiResult> {
    // Tầng 1: Service Binding RPC MERMAID_SVC
    if (this.svc && typeof this.svc.generateDiagram === "function") {
      try {
        const res = await withTimeout(
          this.svc.generateDiagram(request, callerId),
          RPC_AI_TIMEOUT_MS,
          "generateDiagram",
        );
        const code = cleanMermaidCode(res?.code ?? "");
        if (code) {
          return { available: true, ok: true, code, provider: "mermaid_svc" };
        }
      } catch (err) {
        console.warn(
          JSON.stringify({
            level: "warn",
            module: "diagrams",
            op: "generateDiagram",
            message: String(err),
          }),
        );
      }
    }

    // Tầng 2 & 3: Gemini API / Cloudflare Workers AI tích hợp ngay trong bo3dinhduong
    const fallbackAi = await this.callFallbackAi(buildGeneratePrompt(request));
    if (fallbackAi) {
      return { available: true, ok: true, code: fallbackAi.code, provider: fallbackAi.provider };
    }

    // Tầng 4: Tạo sơ đồ Mermaid tiếng Việt có cấu trúc trực tiếp (luôn khả dụng khi dev/preview không có key AI)
    const localCode = buildLocalMermaidDiagram(request);
    return { available: true, ok: true, code: localCode, provider: "local_template" };
  }

  async repairDiagram(
    code: string,
    error: string,
    callerId = MERMAID_PROJECT_KEY,
  ): Promise<ProviderAiResult> {
    // Tầng 1: Service Binding RPC MERMAID_SVC
    if (this.svc && typeof this.svc.repairDiagram === "function") {
      try {
        const res = await withTimeout(
          this.svc.repairDiagram(code, error, callerId),
          RPC_AI_TIMEOUT_MS,
          "repairDiagram",
        );
        const fixed = cleanMermaidCode(res?.code ?? "");
        if (fixed) {
          return { available: true, ok: true, code: fixed, provider: "mermaid_svc" };
        }
      } catch (err) {
        console.warn(
          JSON.stringify({
            level: "warn",
            module: "diagrams",
            op: "repairDiagram",
            message: String(err),
          }),
        );
      }
    }

    // Tầng 2 & 3: Gemini API / Cloudflare Workers AI tích hợp ngay trong bo3dinhduong
    const fallbackAi = await this.callFallbackAi(buildRepairPrompt(code, error));
    if (fallbackAi) {
      return { available: true, ok: true, code: fallbackAi.code, provider: fallbackAi.provider };
    }

    // Tầng 4: Chuẩn hoá cú pháp Mermaid cục bộ
    const fixed = repairLocalMermaidDiagram(code, error);
    return { available: true, ok: true, code: fixed, provider: "local_template" };
  }
}
