import { Extension, Mark, Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import Image from "@tiptap/extension-image";
import { HtmlBlockView } from "./HtmlBlockView";

/**
 * Các phần mở rộng giúp trình soạn thảo trực quan KHÔNG làm mất cấu trúc bài cũ:
 * - HtmlBlock: giữ nguyên khối đặc biệt (ảnh nhãn chú thích, figure, hộp bằng chứng, bảng có class, SVG…)
 * - InlineEl: giữ span/small/sup/sub/b/i có class
 * - KeepAttrs: giữ id (mục lục) và class trên tiêu đề, đoạn, danh sách, ô bảng
 * - Box: khung nền màu soạn được trực tiếp
 */

const outer = (el: HTMLElement) => ({ html: el.outerHTML });

export const HtmlBlock = Node.create({
  name: "htmlBlock",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return { html: { default: "<div></div>" } };
  },
  parseHTML() {
    return [
      { tag: "div", priority: 60, getAttrs: (el) => ((el as HTMLElement).hasAttribute("data-box") ? false : outer(el as HTMLElement)) },
      { tag: "figure", priority: 60, getAttrs: (el) => outer(el as HTMLElement) },
      { tag: "aside", priority: 60, getAttrs: (el) => outer(el as HTMLElement) },
      { tag: "details", priority: 60, getAttrs: (el) => outer(el as HTMLElement) },
      { tag: "section", priority: 60, getAttrs: (el) => outer(el as HTMLElement) },
      { tag: "svg", priority: 60, getAttrs: (el) => outer(el as HTMLElement) },
      { tag: "iframe", priority: 60, getAttrs: (el) => outer(el as HTMLElement) },
      // Bảng có class (bảng thiết kế sẵn) giữ nguyên; bảng trơn thì soạn trực tiếp
      { tag: "table", priority: 60, getAttrs: (el) => ((el as HTMLElement).hasAttribute("class") ? outer(el as HTMLElement) : false) },
    ];
  },
  renderHTML({ node }) {
    const t = document.createElement("template");
    t.innerHTML = String(node.attrs.html ?? "");
    const el = t.content.firstElementChild ?? document.createElement("div");
    return { dom: el };
  },
  addNodeView() {
    return ReactNodeViewRenderer(HtmlBlockView);
  },
});

export const BOX_STYLES: Record<string, { label: string; bg: string; border: string }> = {
  la: { label: "Xanh lá", bg: "#eef6ea", border: "#3a8a27" },
  vang: { label: "Vàng", bg: "#fff6dc", border: "#f4c531" },
  bien: { label: "Xanh biển", bg: "#e6f2f4", border: "#2b7a8a" },
  cam: { label: "Cam", bg: "#fff1ec", border: "#d9822b" },
  xam: { label: "Xám", bg: "#f1f3f2", border: "#6b7d8c" },
  dam: { label: "Xanh đậm", bg: "#16452a", border: "#f4c531" },
};

export const Box = Node.create({
  name: "box",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { tone: { default: "la", parseHTML: (el) => el.getAttribute("data-box") || "la", renderHTML: () => ({}) } };
  },
  parseHTML() {
    return [{ tag: "div[data-box]", priority: 70 }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const s = BOX_STYLES[node.attrs.tone as string] ?? BOX_STYLES.la!;
    const color = node.attrs.tone === "dam" ? "color:#fff;" : "";
    return ["div", mergeAttributes(HTMLAttributes, { "data-box": node.attrs.tone, style: `background:${s.bg};border-left:4px solid ${s.border};border-radius:14px;padding:14px 18px;margin:18px 0;${color}` }), 0];
  },
});

/** Hộp chữ có sẵn của trang (Tóm tắt nhanh, Lưu ý) soạn trực tiếp được như văn bản thường. */
const TEXT_BOXES = ["sum", "warn"];
export const TextBox = Node.create({
  name: "textBox",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { class: { default: "sum", parseHTML: (el) => el.getAttribute("class") } };
  },
  parseHTML() {
    return [{
      tag: "div[class]",
      priority: 65,
      getAttrs: (el) => {
        const e = el as HTMLElement;
        const ok = TEXT_BOXES.some((c) => e.classList.contains(c)) && !e.querySelector("div,figure,table,svg,iframe,img");
        return ok ? null : false;
      },
    }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", HTMLAttributes, 0];
  },
});

export const InlineEl = Mark.create({
  name: "inlineEl",
  excludes: "",
  priority: 1100,
  addAttributes() {
    return {
      tag: { default: "span" },
      class: { default: null },
      style: { default: null },
    };
  },
  parseHTML() {
    const get = (el: HTMLElement | string) => {
      const e = el as HTMLElement;
      return { tag: e.tagName.toLowerCase(), class: e.getAttribute("class"), style: e.getAttribute("style") };
    };
    return [
      { tag: "span[class]", getAttrs: get },
      { tag: "small", getAttrs: get },
      { tag: "sup", getAttrs: get },
      { tag: "sub", getAttrs: get },
      { tag: "b[class]", getAttrs: get },
      { tag: "i[class]", getAttrs: get },
    ];
  },
  renderHTML({ mark }) {
    const { tag, ...rest } = mark.attrs as { tag: string; class: string | null; style: string | null };
    const attrs: Record<string, string> = {};
    if (rest.class) attrs.class = rest.class;
    if (rest.style) attrs.style = rest.style;
    return [tag || "span", attrs, 0];
  },
});

export const KeepAttrs = Extension.create({
  name: "keepAttrs",
  addGlobalAttributes() {
    return [
      {
        types: ["heading", "paragraph", "bulletList", "orderedList", "blockquote", "tableCell", "tableHeader", "tableRow"],
        attributes: {
          id: { default: null, parseHTML: (el) => el.getAttribute("id"), renderHTML: (a) => (a.id ? { id: a.id } : {}) },
          class: { default: null, parseHTML: (el) => el.getAttribute("class"), renderHTML: (a) => (a.class ? { class: a.class } : {}) },
        },
      },
      {
        types: ["link"],
        attributes: { class: { default: null, parseHTML: (el) => el.getAttribute("class"), renderHTML: (a) => (a.class ? { class: a.class } : {}) } },
      },
    ];
  },
});

export const SiteImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      class: { default: null },
      style: { default: null },
      width: { default: null },
      height: { default: null },
      loading: { default: "lazy" },
    };
  },
}).configure({ inline: false, allowBase64: false });
