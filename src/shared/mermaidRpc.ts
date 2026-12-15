/** Hợp đồng dùng chung (Shared Contract v2) đồng bộ 100% với mermaidliveeditor (MermaidService). */
export const MERMAID_PROJECT_KEY = "bo3dinhduong";
export const MERMAID_EDITOR_BASE = "https://mermaid.duyvo.win";

export type DiagramFormat = "png" | "svg";
export type DiagramAssetFormat = "png" | "svg" | "og";
export type DiagramEngineKind = "mermaid" | "infographic";

/** Khớp hoàn toàn với src/shared/rpcContracts.ts của repo quocduy240/Mermaid-Live_Editor. */
export interface RpcDiagramSummary {
  slug: string;
  title: string;
  projectKey?: string;
  /** Trường tương thích ngược nếu provider cũ gửi `project` hoặc `id`. */
  project?: string | null;
  id?: string;
  diagramType?: string;
  rough?: boolean;
  version?: number;
  hasPng: boolean;
  hasSvg: boolean;
  updatedAt: number | string;
}

export interface RpcDiagramImageResult {
  found: boolean;
  contentType?: string;
  bytes?: ArrayBuffer;
  etag?: string;
}

export type DiagramKindOption = "auto" | "flowchart" | "sequence" | "mindmap" | "timeline";
export type DiagramDirectionOption = "TD" | "LR";
export type DiagramDetailOption = "compact" | "normal" | "detailed";

export interface RpcGenerateDiagramRequest {
  sourceText: string;
  kind?: string;
  direction?: string;
  language?: string;
  detail?: string;
}

export interface MermaidServiceRpc {
  listDiagrams(projectKey?: string): Promise<RpcDiagramSummary[]>;
  getDiagramImage(slug: string, format: DiagramFormat): Promise<RpcDiagramImageResult>;
  generateDiagram?(request: RpcGenerateDiagramRequest, callerId?: string): Promise<{ code: string }>;
  repairDiagram?(code: string, error: string, callerId?: string): Promise<{ code: string }>;
}

/** Bản ghi sơ đồ công khai (trả qua /api/diagrams cho /so-do, /kien-thuc, /video, /cach-bien-soan). */
export interface PublicDiagramDto {
  slug: string;
  title: string;
  projectKey: string;
  diagramType?: string;
  engine: DiagramEngineKind;
  rough: boolean;
  version: number;
  hasPng: boolean;
  hasSvg: boolean;
  updatedAt: string;
  embedUrl: string;
  svgUrl: string | null;
  ogUrl: string;
}

export interface PublicDiagramsResponse {
  diagrams: PublicDiagramDto[];
  serviceAvailable: boolean;
}

/** Bản ghi sơ đồ cho /admin kèm đường dẫn mở trình vẽ ngoài. */
export interface AdminDiagramDto extends PublicDiagramDto {
  editUrl: string;
}

export interface AdminDiagramsResponse {
  diagrams: AdminDiagramDto[];
  serviceAvailable: boolean;
}

export type DiagramAiProvider = "mermaid_svc" | "gemini" | "workers_ai" | "local_template";

export interface AdminGenerateDiagramResponse {
  code: string;
  editorUrl: string;
  provider?: DiagramAiProvider;
}

function toUrlSafeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/**
 * Tạo đường dẫn mở thẳng mã Mermaid vừa sinh vào trình vẽ https://mermaid.duyvo.win/#base64:...
 * Khớp hoàn toàn với bộ giải mã deserializeState trong Mermaid-Live_Editor/src/utils/serde.ts.
 */
export function buildMermaidEditorUrl(code: string, opts?: { rough?: boolean }): string {
  const state = {
    code: code.trim(),
    mermaid: JSON.stringify({ theme: "default" }),
    rough: Boolean(opts?.rough),
    panZoom: true,
    grid: true,
  };
  return `${MERMAID_EDITOR_BASE}/#base64:${toUrlSafeBase64Utf8(JSON.stringify(state))}`;
}
