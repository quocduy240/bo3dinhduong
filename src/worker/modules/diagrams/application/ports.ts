import type { DiagramFormat, RpcDiagramImageResult, RpcDiagramSummary } from "@shared/mermaidRpc";

export type ProviderImageFetchResult =
  | { available: true; image: RpcDiagramImageResult }
  | { available: false };

export type ProviderListResult =
  | { available: true; items: RpcDiagramSummary[] }
  | { available: false; items: [] };

export interface DiagramProviderPort {
  getDiagramImage(slug: string, format: DiagramFormat): Promise<ProviderImageFetchResult>;
  listDiagrams(project: string): Promise<ProviderListResult>;
}
