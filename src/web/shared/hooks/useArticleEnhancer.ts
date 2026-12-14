import { useEffect, type RefObject } from "react";
import type { GlossaryTerm } from "@shared/contracts";
import { normalizeDiagramFormat } from "@shared/diagramShortcode";
import { createRoot } from "react-dom/client";
import { createElement } from "react";
import { LiteYouTube } from "../ui/LiteYouTube";
import { Bo3DiagramFigure } from "../ui/Bo3DiagramFigure";

export interface ArticleEnhancerOptions {
  editableDiagrams?: boolean;
  onZoomDiagram?: (src: string, alt: string) => void;
}

/**
 * Làm giàu nội dung bài lấy từ D1 sau khi hiển thị:
 * 1) gắn chú thích từ điển cho lần xuất hiện đầu của mỗi thuật ngữ (chạm để xem, không rời trang)
 * 2) biến <figure class="vid" data-yt> thành video phát tại chỗ
 * 3) nâng cấp <figure class="bo3-diagram" data-diagram-slug> thành <Bo3DiagramFigure />
 * 4) liên kết ngoài mở tab mới
 */
export function useArticleEnhancer(
  ref: RefObject<HTMLElement | null>,
  html: string | undefined,
  glossary: GlossaryTerm[] | undefined,
  watermark: string | null = null,
  options?: ArticleEnhancerOptions,
) {
  const editableDiagrams = options?.editableDiagrams ?? false;
  const onZoomDiagram = options?.onZoomDiagram;

  useEffect(() => {
    const root = ref.current;
    if (!root || !html) return;
    const roots: ReturnType<typeof createRoot>[] = [];
    root.querySelectorAll<HTMLElement>("figure.vid[data-yt]").forEach((f) => {
      const host = document.createElement("div");
      f.prepend(host);
      const r = createRoot(host);
      r.render(createElement(LiteYouTube, { id: f.dataset.yt!, title: f.dataset.title ?? "Video Duy Vo", start: Number(f.dataset.start) || 0 }));
      roots.push(r);
    });
    root.querySelectorAll<HTMLElement>("figure.bo3-diagram[data-diagram-slug]").forEach((f) => {
      const slug = f.dataset.diagramSlug ?? "";
      if (!slug) return;
      const host = document.createElement("div");
      f.replaceWith(host);
      const r = createRoot(host);
      r.render(
        createElement(Bo3DiagramFigure, {
          slug,
          caption: f.dataset.diagramCaption,
          alt: f.dataset.diagramAlt,
          format: normalizeDiagramFormat(f.dataset.diagramFormat),
          editable: editableDiagrams,
          onZoom: onZoomDiagram,
        }),
      );
      roots.push(r);
    });
    // 4) dấu ấn "Duy Vo" trên ảnh trong bài (bỏ qua ảnh đã in dấu ấn khi tải lên và sơ đồ Mermaid)
    if (watermark) {
      root.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
        if (img.closest(".wm, figure.vid, figure.bo3-diagram, a") || /-wm\.[a-z]+$/i.test(img.getAttribute("src") ?? "")) return;
        const w = Number(img.getAttribute("width") ?? 0);
        if (w && w < 160) return;
        const span = document.createElement("span");
        span.className = "wm"; span.dataset.wm = watermark;
        img.replaceWith(span); span.append(img);
      });
    }
    root.querySelectorAll<HTMLAnchorElement>('a[href^="http"]').forEach((a) => {
      if (a.hostname !== location.hostname) { a.target = "_blank"; a.rel = "noopener"; }
    });
    if (glossary?.length) {
      const used = new Set<string>();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => n.parentElement?.closest("a,h1,h2,h3,figcaption,svg,table,.refs,.gl,button,figure.bo3-diagram") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      for (let node of nodes) {
        for (const { term, definition } of glossary) {
          if (used.has(term) || !node.parentNode) continue;
          const i = node.data.indexOf(term);
          if (i < 0) continue;
          const hit = node.splitText(i);
          const rest = hit.splitText(term.length);
          const abbr = document.createElement("abbr");
          abbr.className = "gl"; abbr.title = definition; abbr.tabIndex = 0; abbr.textContent = term;
          hit.replaceWith(abbr);
          used.add(term);
          node = rest;
        }
      }
    }
    return () => roots.forEach((r) => setTimeout(() => r.unmount()));
  }, [ref, html, glossary, watermark, editableDiagrams, onZoomDiagram]);
}
