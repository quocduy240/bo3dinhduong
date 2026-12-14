import { useCallback, useMemo } from "react";
import type { PublicDiagramDto, PublicDiagramsResponse } from "@shared/mermaidRpc";
import { normalizeVi } from "@shared/text";
import { useApi } from "./useApi";

export interface DiagramMatchCriteria {
  slugs?: string[];
  keywords?: string[];
}

/**
 * Lấy danh sách sơ đồ & infographic thuộc dự án bo3dinhduong từ /api/diagrams (MERMAID_SVC).
 * Cung cấp hàm tìm kiếm mềm theo slug chuẩn hoặc từ khoá tiếng Việt không dấu.
 */
export function usePublicDiagrams() {
  const { data, error } = useApi<PublicDiagramsResponse>("/diagrams");
  const diagrams = useMemo(() => data?.diagrams ?? [], [data]);
  const serviceAvailable = data?.serviceAvailable ?? false;
  const loading = !data && !error;

  const matchDiagram = useCallback(
    (criteria: DiagramMatchCriteria): PublicDiagramDto | null => {
      if (diagrams.length === 0) return null;
      if (criteria.slugs?.length) {
        for (const s of criteria.slugs) {
          const exact = diagrams.find((d) => d.slug === s);
          if (exact) return exact;
        }
        for (const s of criteria.slugs) {
          const partial = diagrams.find((d) => d.slug.includes(s));
          if (partial) return partial;
        }
      }
      if (criteria.keywords?.length) {
        for (const kw of criteria.keywords) {
          const nkw = normalizeVi(kw);
          if (!nkw) continue;
          const hit = diagrams.find((d) => normalizeVi(`${d.title} ${d.slug}`).includes(nkw));
          if (hit) return hit;
        }
      }
      return null;
    },
    [diagrams],
  );

  return { diagrams, serviceAvailable, loading, error, matchDiagram };
}
