import type { DiagramFormat, MermaidServiceRpc } from "@shared/mermaidRpc";
import type {
  DiagramProviderPort,
  ProviderImageFetchResult,
  ProviderListResult,
} from "../application/ports";

/**
 * Adapter gọi Service Binding RPC sang Worker mermaidliveeditor (entrypoint MermaidService).
 * Khi chạy dev đơn lẻ không có dịch vụ đích, hạ cấp êm ái (available: false) thay vì làm sập Worker.
 */
export class MermaidServiceAdapter implements DiagramProviderPort {
  constructor(private readonly svc?: MermaidServiceRpc) {}

  async getDiagramImage(slug: string, format: DiagramFormat): Promise<ProviderImageFetchResult> {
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

  async listDiagrams(project: string): Promise<ProviderListResult> {
    if (!this.svc || typeof this.svc.listDiagrams !== "function") {
      return { available: false, items: [] };
    }
    try {
      const items = await this.svc.listDiagrams(project);
      return { available: true, items: Array.isArray(items) ? items : [] };
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          module: "diagrams",
          op: "listDiagrams",
          project,
          message: String(err),
        }),
      );
      return { available: false, items: [] };
    }
  }
}
