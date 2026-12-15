import type {
  DiagramAiProvider,
  DiagramAssetFormat,
  RpcDiagramImageResult,
  RpcDiagramSummary,
  RpcGenerateDiagramRequest,
} from "@shared/mermaidRpc";

export type ProviderImageFetchResult =
  | { available: true; image: RpcDiagramImageResult }
  | { available: false };

export type ProviderListResult =
  | { available: true; items: RpcDiagramSummary[] }
  | { available: false; items: [] };

export type ProviderAiResult =
  | { available: true; ok: true; code: string; provider?: DiagramAiProvider }
  | { available: true; ok: false; error: string }
  | { available: false; ok: false; error: string };

export interface DiagramProviderPort {
  getDiagramImage(slug: string, format: DiagramAssetFormat): Promise<ProviderImageFetchResult>;
  listDiagrams(projectKey: string): Promise<ProviderListResult>;
  generateDiagram(request: RpcGenerateDiagramRequest, callerId?: string): Promise<ProviderAiResult>;
  repairDiagram(code: string, error: string, callerId?: string): Promise<ProviderAiResult>;
}
