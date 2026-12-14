import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useState } from "react";
import { sanitizePreviewHtml } from "@shared/sanitizePreviewHtml";

/** Khối đặc biệt giữ nguyên HTML: xem trước như trên trang, bấm "Sửa HTML" để chỉnh mã của riêng khối này. */
export function HtmlBlockView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(node.attrs.html ?? ""));
  return (
    <NodeViewWrapper className={`group relative my-4 rounded-xl ring-2 ${selected ? "ring-sun" : "ring-transparent hover:ring-black/10"}`} data-drag-handle>
      <div contentEditable={false} className="absolute -top-3 right-2 z-10 hidden gap-1 group-hover:flex [.ring-sun_&]:flex">
        <span className="rounded-full bg-deep px-2 py-0.5 text-[11px] font-bold text-white">Khối đặc biệt</span>
        <button type="button" onClick={() => { setDraft(String(node.attrs.html ?? "")); setEditing((v) => !v); }} className="rounded-full bg-sun px-2 py-0.5 text-[11px] font-bold text-deep">{editing ? "Đóng" : "Sửa HTML"}</button>
        <button type="button" onClick={() => deleteNode()} className="rounded-full bg-[#a3412b] px-2 py-0.5 text-[11px] font-bold text-white">Xoá</button>
      </div>
      {editing ? (
        <div contentEditable={false} className="rounded-xl bg-paper p-2">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={10} className="w-full rounded-lg border border-black/15 p-2 font-mono text-[12px]" />
          <button type="button" onClick={() => { updateAttributes({ html: draft }); setEditing(false); }} className="mt-1 rounded-full bg-deep px-3 py-1 text-xs font-bold text-white">Áp dụng</button>
        </div>
      ) : (
        <div contentEditable={false} className="pointer-events-none" dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(String(node.attrs.html ?? "")) }} />
      )}
    </NodeViewWrapper>
  );
}
