import { MERMAID_PROJECT_KEY, type AdminDiagramsResponse, type DiagramFormat } from "@shared/mermaidRpc";
import {
  etagMatches,
  parseDiagramFile,
  resolveDiagramContentType,
  toAdminDiagramDto,
} from "../domain/diagram";
import type { DiagramProviderPort } from "./ports";

export type DiagramImageResponse =
  | { kind: "invalid" }
  | { kind: "unavailable" }
  | { kind: "not_found" }
  | { kind: "not_modified"; format: DiagramFormat; etag: string }
  | { kind: "ok"; format: DiagramFormat; bytes: ArrayBuffer; contentType: string; etag?: string };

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

export async function listProjectDiagrams(provider: DiagramProviderPort): Promise<AdminDiagramsResponse> {
  const res = await provider.listDiagrams(MERMAID_PROJECT_KEY);
  if (!res.available) {
    return { diagrams: [], serviceAvailable: false };
  }
  const diagrams = res.items
    .map(toAdminDiagramDto)
    .filter((item): item is NonNullable<typeof item> => item !== null);
  return { diagrams, serviceAvailable: true };
}
