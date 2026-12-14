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

/**
 * Adapter gọi Service Binding RPC sang Worker mermaidliveeditor (entrypoint MermaidService).
 * Khi chạy dev đơn lẻ không có dịch vụ đích, hạ cấp êm ái (available: false) thay vì làm sập Worker.
 */
export class MermaidServiceAdapter implements DiagramProviderPort {
  constructor(private readonly svc?: MermaidServiceRpc) {}

  async getDiagramImage(slug: string, format: DiagramAssetFormat): Promise<ProviderImageFetchResult> {
    if (format === "og") {
      return this.fetchOgImageWithFallback(slug);
    }
    if (!this.svc || typeof this.svc.getDiagramImage !== "function") {
      return { available: false };
    }
    try {
      const image = await this.svc.getDiagramImage(slug, format);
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
      return { available: false };
    }
  }

  /**
   * Ảnh OG 1200x630 (/i/:slug.og.png) từ mermaid.duyvo.win; nếu sơ đồ cũ chưa có ảnh OG
   * sẽ tự động dự phòng sang ảnh PNG chính qua Service Binding MERMAID_SVC.
   */
  private async fetchOgImageWithFallback(slug: string): Promise<ProviderImageFetchResult> {
    try {
      const upstream = await fetch(`${MERMAID_EDITOR_BASE}/i/${encodeURIComponent(slug)}.og.png`, {
        headers: { Accept: "image/png" },
      });
      if (upstream.ok) {
        const bytes = await upstream.arrayBuffer();
        const contentType = upstream.headers.get("Content-Type") ?? "image/png";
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
          op: "fetchOgImage",
          slug,
          message: String(err),
        }),
      );
    }

    // Dự phòng sang PNG gốc qua RPC nếu chưa có ảnh OG riêng
    if (!this.svc || typeof this.svc.getDiagramImage !== "function") {
      return { available: false };
    }
    try {
      const fallback = await this.svc.getDiagramImage(slug, "png");
      return { available: true, image: fallback };
    } catch {
      return { available: false };
    }
  }

  async listDiagrams(projectKey: string): Promise<ProviderListResult> {
    if (!this.svc || typeof this.svc.listDiagrams !== "function") {
      return { available: false, items: [] };
    }
    try {
      const items = await this.svc.listDiagrams(projectKey);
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
    if (!this.svc || typeof this.svc.generateDiagram !== "function") {
      return {
        available: false,
        ok: false,
        error: "Dịch vụ AI vẽ sơ đồ (MERMAID_SVC) chưa khả dụng ở môi trường hiện tại.",
      };
    }
    try {
      const res = await this.svc.generateDiagram(request, callerId);
      const code = (res?.code ?? "").trim();
      if (!code) {
        return { available: true, ok: false, error: "AI chưa trả về mã sơ đồ hợp lệ, vui lòng thử lại." };
      }
      return { available: true, ok: true, code };
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          module: "diagrams",
          op: "generateDiagram",
          message: String(err),
        }),
      );
      return {
        available: true,
        ok: false,
        error: "Không gọi được AI vẽ sơ đồ lúc này (kiểm tra hạn mức AI hoặc cấu hình GEMINI_API_KEY bên mermaidliveeditor).",
      };
    }
  }

  async repairDiagram(
    code: string,
    error: string,
    callerId = MERMAID_PROJECT_KEY,
  ): Promise<ProviderAiResult> {
    if (!this.svc || typeof this.svc.repairDiagram !== "function") {
      return {
        available: false,
        ok: false,
        error: "Dịch vụ AI sửa mã sơ đồ (MERMAID_SVC) chưa khả dụng ở môi trường hiện tại.",
      };
    }
    try {
      const res = await this.svc.repairDiagram(code, error, callerId);
      const fixed = (res?.code ?? "").trim();
      if (!fixed) {
        return { available: true, ok: false, error: "AI chưa sửa được mã sơ đồ, vui lòng thử chỉnh tay." };
      }
      return { available: true, ok: true, code: fixed };
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          module: "diagrams",
          op: "repairDiagram",
          message: String(err),
        }),
      );
      return {
        available: true,
        ok: false,
        error: "Không gọi được AI sửa mã sơ đồ lúc này.",
      };
    }
  }
}
