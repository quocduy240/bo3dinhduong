/** Hợp đồng dùng chung (Shared Contract v1) giữa Consumer bo3dinhduong và Provider mermaidliveeditor (MermaidService). */
export const MERMAID_PROJECT_KEY = "bo3dinhduong";
export const MERMAID_EDITOR_BASE = "https://mermaid.duyvo.win";

export type DiagramFormat = "png" | "svg";

export interface RpcDiagramSummary {
  id: string;
  slug: string;
  title: string;
  project: string | null;
  updatedAt: string;
  hasPng: boolean;
  hasSvg: boolean;
}

export interface RpcDiagramImageResult {
  found: boolean;
  contentType?: string;
  bytes?: ArrayBuffer;
  etag?: string;
}

export interface MermaidServiceRpc {
  listDiagrams(project?: string): Promise<RpcDiagramSummary[]>;
  getDiagramImage(slug: string, format: DiagramFormat): Promise<RpcDiagramImageResult>;
}

/** Bản ghi sơ đồ trả cho /admin sau khi gắn sẵn đường dẫn nhúng cùng tên miền và đường dẫn sửa ngoài. */
export interface AdminDiagramDto extends RpcDiagramSummary {
  embedUrl: string;
  editUrl: string;
}

export interface AdminDiagramsResponse {
  diagrams: AdminDiagramDto[];
  serviceAvailable: boolean;
}
