import {
  MERMAID_PROJECT_KEY,
  buildMermaidEditorUrl,
  type AdminDiagramsResponse,
  type AdminGenerateDiagramResponse,
  type DiagramAssetFormat,
  type PublicDiagramsResponse,
  type RpcGenerateDiagramRequest,
} from "@shared/mermaidRpc";
import { AppError } from "../../../core/errors";
import {
  etagMatches,
  parseDiagramFile,
  resolveDiagramContentType,
  toAdminDiagramDto,
  toPublicDiagramDto,
} from "../domain/diagram";
import type { DiagramProviderPort } from "./ports";

export type DiagramImageResponse =
  | { kind: "invalid" }
  | { kind: "unavailable" }
  | { kind: "not_found" }
  | { kind: "not_modified"; format: DiagramAssetFormat; etag: string }
  | { kind: "ok"; format: DiagramAssetFormat; bytes: ArrayBuffer; contentType: string; etag?: string };

export async function getDiagramImageFile(
  provider: DiagramProviderPort,
  file: string,
  ifNoneMatch?: string | null,
): Promise<DiagramImageResponse> {
  const parsed = parseDiagramFile(file);
  if (!parsed) return { kind: "invalid" };

  const res = await provider.getDiagramImage(parsed.slug, parsed.format);
  if (!res.available) return { kind: "unavailable" };

  const img = res.image;
  if (!img.found || !img.bytes) return { kind: "not_found" };

  if (img.etag && etagMatches(ifNoneMatch, img.etag)) {
    return { kind: "not_modified", format: parsed.format, etag: img.etag };
  }

  return {
    kind: "ok",
    format: parsed.format,
    bytes: img.bytes,
    contentType: resolveDiagramContentType(parsed.format, img.contentType),
    etag: img.etag,
  };
}

export async function listPublicProjectDiagrams(
  provider: DiagramProviderPort,
): Promise<PublicDiagramsResponse> {
  const res = await provider.listDiagrams(MERMAID_PROJECT_KEY);
  if (!res.available) {
    return { diagrams: [], serviceAvailable: false };
  }
  const diagrams = res.items
    .map(toPublicDiagramDto)
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { diagrams, serviceAvailable: true };
}

export async function listProjectDiagrams(provider: DiagramProviderPort): Promise<AdminDiagramsResponse> {
  const res = await provider.listDiagrams(MERMAID_PROJECT_KEY);
  if (!res.available) {
    return { diagrams: [], serviceAvailable: false };
  }
  const diagrams = res.items
    .map(toAdminDiagramDto)
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { diagrams, serviceAvailable: true };
}

export async function generateArticleDiagram(
  provider: DiagramProviderPort,
  request: RpcGenerateDiagramRequest,
): Promise<AdminGenerateDiagramResponse> {
  const sourceText = request.sourceText.trim();
  if (sourceText.length < 15) {
    throw new AppError("VALIDATION", "Nội dung mô tả sơ đồ cần ít nhất 15 ký tự.");
  }
  const res = await provider.generateDiagram(
    {
      sourceText: sourceText.slice(0, 6000),
      kind: request.kind && request.kind !== "auto" ? request.kind : undefined,
      direction: request.direction,
      language: request.language ?? "vi",
      detail: request.detail ?? "normal",
    },
    MERMAID_PROJECT_KEY,
  );
  if (!res.available) {
    throw new AppError("CONFLICT", res.error);
  }
  if (!res.ok) {
    throw new AppError("VALIDATION", res.error);
  }
  return {
    code: res.code,
    editorUrl: buildMermaidEditorUrl(res.code),
    ...(res.provider ? { provider: res.provider } : {}),
  };
}

export async function repairArticleDiagram(
  provider: DiagramProviderPort,
  code: string,
  error: string,
): Promise<AdminGenerateDiagramResponse> {
  if (!code.trim()) {
    throw new AppError("VALIDATION", "Thiếu mã Mermaid cần sửa.");
  }
  const res = await provider.repairDiagram(code.slice(0, 20000), error.slice(0, 3000), MERMAID_PROJECT_KEY);
  if (!res.available) {
    throw new AppError("CONFLICT", res.error);
  }
  if (!res.ok) {
    throw new AppError("VALIDATION", res.error);
  }
  return {
    code: res.code,
    editorUrl: buildMermaidEditorUrl(res.code),
    ...(res.provider ? { provider: res.provider } : {}),
  };
}
