import { useEffect, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontFamily, FontSize, BackgroundColor } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder, CharacterCount } from "@tiptap/extensions";
import { slugify } from "@shared/text";
import { BOX_STYLES, Box, HtmlBlock, InlineEl, KeepAttrs, SiteImage, TextBox } from "./extensions";

const COLORS = ["#1b2a1e", "#16452a", "#3a8a27", "#2b7a8a", "#c9a227", "#d9822b", "#a3412b", "#6b7d8c", "#ffffff"];
const MARKS = ["#fff3a8", "#d9f2c7", "#cfeaf0", "#ffe0cc", "#f6d1d1", "#e8e1f5"];
const FONTS: [string, string][] = [
  ["Mặc định (Be Vietnam Pro)", ""],
  ["Có chân (Serif)", "Georgia, 'Times New Roman', serif"],
  ["Đơn cách (Mono)", "ui-monospace, Menlo, Consolas, monospace"],
  ["Hệ thống", "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"],
];
const SIZES = ["", "14px", "16px", "18px", "20px", "24px", "28px", "32px"];

/** Gắn id cho h2/h3 chưa có id để mục lục và liên kết #neo hoạt động. */
export function ensureHeadingIds(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const used = new Set([...doc.querySelectorAll("[id]")].map((e) => e.id));
  doc.querySelectorAll("h2:not([id]), h3:not([id])").forEach((h) => {
    let id = slugify(h.textContent ?? "") || "muc";
    for (let i = 2; used.has(id); i++) id = `${slugify(h.textContent ?? "")}-${i}`;
    used.add(id);
    h.id = id;
  });
  return doc.body.innerHTML;
}

function Btn({ on, title, active, disabled, children }: { on: () => void; title: string; active?: boolean; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" title={title} aria-label={title} aria-pressed={active} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={on}
      className={`grid h-9 min-w-9 place-items-center rounded-lg px-1.5 text-[15px] font-bold transition disabled:opacity-30 ${active ? "bg-deep text-white" : "text-ink hover:bg-panel"}`}>
      {children}
    </button>
  );
}

function Swatches({ colors, onPick, onClear, label }: { colors: string[]; onPick: (c: string) => void; onClear: () => void; label: string }) {
  return (
    <div className="absolute left-0 top-10 z-30 w-56 rounded-xl border border-black/10 bg-white p-2.5 shadow-lg" onMouseDown={(e) => e.preventDefault()}>
      <p className="mb-1.5 text-xs font-bold text-soft">{label}</p>
      <div className="grid grid-cols-6 gap-1.5">
        {colors.map((c) => <button key={c} type="button" title={c} onClick={() => onPick(c)} className="h-7 w-7 rounded-md ring-1 ring-black/15" style={{ background: c }} />)}
        <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-md bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] ring-1 ring-black/15" title="Màu tuỳ chọn">
          <input type="color" className="absolute inset-0 opacity-0" onChange={(e) => onPick(e.target.value)} />
        </label>
      </div>
      <button type="button" onClick={onClear} className="mt-2 w-full rounded-md bg-panel py-1 text-xs font-bold">Bỏ màu</button>
    </div>
  );
}

const Sep = () => <span className="mx-0.5 h-6 w-px self-center bg-black/10" />;

function Toolbar({ editor, onUpload }: { editor: Editor; onUpload: (f: File) => Promise<string> }) {
  const [menu, setMenu] = useState<"" | "color" | "mark" | "box" | "image">("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: e.isActive("heading", { level: 2 }) ? "h2" : e.isActive("heading", { level: 3 }) ? "h3" : e.isActive("heading", { level: 4 }) ? "h4" : "p",
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"),
      left: e.isActive({ textAlign: "left" }), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }), justify: e.isActive({ textAlign: "justify" }),
      font: (e.getAttributes("textStyle").fontFamily as string) ?? "", size: (e.getAttributes("textStyle").fontSize as string) ?? "",
      color: (e.getAttributes("textStyle").color as string) ?? "", table: e.isActive("table"), box: e.isActive("box"), image: e.isActive("image"),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();
  // Chèn ảnh kèm một đoạn trống phía sau để gõ tiếp, không đè lên ảnh
  const addImage = (src: string, alt: string) => c().insertContent([{ type: "image", attrs: { src, alt } }, { type: "paragraph" }]).run();
  const toggle = (m: typeof menu) => setMenu((v) => (v === m ? "" : m));

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try { const url = await onUpload(f); addImage(url, f.name.replace(/\.[a-z0-9]+$/i, "")); }
    catch (e) { alert((e as Error).message); }
    finally { setBusy(false); setMenu(""); if (fileRef.current) fileRef.current.value = ""; }
  };

  return (
    <div className="sticky top-[103px] z-20 flex flex-wrap items-center gap-0.5 rounded-t-2xl border-b border-black/10 bg-white/95 p-1.5 backdrop-blur">
      <Btn title="Hoàn tác" on={() => c().undo().run()} disabled={!s.undo}>↶</Btn>
      <Btn title="Làm lại" on={() => c().redo().run()} disabled={!s.redo}>↷</Btn>
      <Sep />
      <select aria-label="Kiểu đoạn" value={s.block} className="h-9 rounded-lg bg-panel px-2 text-sm font-semibold"
        onChange={(e) => { const v = e.target.value; if (v === "p") c().setParagraph().run(); else c().setHeading({ level: Number(v[1]) as 2 | 3 | 4 }).run(); }}>
        <option value="p">Đoạn văn</option><option value="h2">Tiêu đề mục (H2)</option><option value="h3">Tiêu đề nhỏ (H3)</option><option value="h4">Tiêu đề phụ (H4)</option>
      </select>
      <select aria-label="Font chữ" value={s.font} className="h-9 max-w-36 rounded-lg bg-panel px-2 text-sm"
        onChange={(e) => (e.target.value ? c().setFontFamily(e.target.value).run() : c().unsetFontFamily().run())}>
        {FONTS.map(([l, v]) => <option key={l} value={v}>{l}</option>)}
      </select>
      <select aria-label="Cỡ chữ" value={s.size} className="h-9 rounded-lg bg-panel px-2 text-sm"
        onChange={(e) => (e.target.value ? c().setFontSize(e.target.value).run() : c().unsetFontSize().run())}>
        {SIZES.map((v) => <option key={v} value={v}>{v ? v.replace("px", "") : "Cỡ"}</option>)}
      </select>
      <Sep />
      <Btn title="Đậm (Ctrl+B)" on={() => c().toggleBold().run()} active={s.bold}>B</Btn>
      <Btn title="Nghiêng (Ctrl+I)" on={() => c().toggleItalic().run()} active={s.italic}><i>I</i></Btn>
      <Btn title="Gạch chân (Ctrl+U)" on={() => c().toggleUnderline().run()} active={s.underline}><u>U</u></Btn>
      <Btn title="Gạch ngang" on={() => c().toggleStrike().run()} active={s.strike}><s>S</s></Btn>
      <span className="relative">
        <Btn title="Màu chữ" on={() => toggle("color")}><span className="border-b-4 leading-none" style={{ borderColor: s.color || "#1b2a1e" }}>A</span></Btn>
        {menu === "color" && <Swatches label="Màu chữ" colors={COLORS} onPick={(v) => { c().setColor(v).run(); setMenu(""); }} onClear={() => { c().unsetColor().run(); setMenu(""); }} />}
      </span>
      <span className="relative">
        <Btn title="Tô nền chữ" on={() => toggle("mark")}><span className="rounded bg-[#fff3a8] px-1">ab</span></Btn>
        {menu === "mark" && <Swatches label="Tô nền chữ" colors={MARKS} onPick={(v) => { c().setHighlight({ color: v }).run(); setMenu(""); }} onClear={() => { c().unsetHighlight().unsetBackgroundColor().run(); setMenu(""); }} />}
      </span>
      <Sep />
      <Btn title="Căn trái" on={() => c().setTextAlign("left").run()} active={s.left}>⯇</Btn>
      <Btn title="Căn giữa" on={() => c().setTextAlign("center").run()} active={s.center}>≡</Btn>
      <Btn title="Căn phải" on={() => c().setTextAlign("right").run()} active={s.right}>⯈</Btn>
      <Btn title="Căn đều" on={() => c().setTextAlign("justify").run()} active={s.justify}>☰</Btn>
      <Sep />
      <Btn title="Danh sách chấm" on={() => c().toggleBulletList().run()} active={s.bullet}>•≡</Btn>
      <Btn title="Danh sách số" on={() => c().toggleOrderedList().run()} active={s.ordered}>1.</Btn>
      <Btn title="Trích dẫn" on={() => c().toggleBlockquote().run()} active={s.quote}>❝</Btn>
      <Btn title="Đường kẻ ngang" on={() => c().setHorizontalRule().run()}>―</Btn>
      <Btn title="Chèn / sửa liên kết" active={s.link} on={() => {
        const prev = (editor.getAttributes("link").href as string) ?? "";
        const url = window.prompt("Dán đường dẫn (để trống để gỡ liên kết):", prev || "https://");
        if (url === null) return;
        if (!url.trim() || url === "https://") c().extendMarkRange("link").unsetLink().run();
        else c().extendMarkRange("link").setLink({ href: url.trim(), target: /^https?:/.test(url) && !url.includes("bo3dinhduong") ? "_blank" : null }).run();
      }}>🔗</Btn>
      <Sep />
      <span className="relative">
        <Btn title="Chèn ảnh" on={() => toggle("image")} disabled={busy}>{busy ? "…" : "🖼"}</Btn>
        {menu === "image" && (
          <div className="absolute left-0 top-10 z-30 w-60 space-y-1.5 rounded-xl border border-black/10 bg-white p-2.5 shadow-lg">
            <button type="button" onClick={() => fileRef.current?.click()} className="w-full rounded-lg bg-deep py-2 text-sm font-bold text-white">Tải ảnh từ máy / điện thoại</button>
            <button type="button" onClick={() => { const u = window.prompt("Đường dẫn ảnh (vd /media/img/ten-anh.jpg):"); if (u) addImage(u.trim(), ""); setMenu(""); }} className="w-full rounded-lg bg-panel py-2 text-sm font-bold">Dùng đường dẫn ảnh</button>
            <p className="text-[11px] text-soft">Ảnh tự thu nhỏ còn tối đa 1400px và nén WebP trước khi tải lên.</p>
          </div>)}
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void upload(e.target.files?.[0])} />
      </span>
      {s.image && (["100%", "75%", "50%"] as const).map((w) => (
        <Btn key={w} title={`Ảnh rộng ${w}`} on={() => c().updateAttributes("image", { style: `width:${w};margin-left:auto;margin-right:auto;display:block` }).run()}><span className="text-xs">{w}</span></Btn>))}
      <Btn title="Chèn bảng 3×3" on={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>▦</Btn>
      <span className="relative">
        <Btn title="Khung nền màu" active={s.box} on={() => toggle("box")}>▣</Btn>
        {menu === "box" && (
          <div className="absolute right-0 top-10 z-30 w-48 space-y-1 rounded-xl border border-black/10 bg-white p-2 shadow-lg sm:left-0 sm:right-auto">
            {Object.entries(BOX_STYLES).map(([k, b]) => (
              <button key={k} type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-panel"
                onClick={() => { if (s.box) c().updateAttributes("box", { tone: k }).run(); else c().wrapIn("box", { tone: k }).run(); setMenu(""); }}>
                <span className="h-5 w-5 rounded" style={{ background: b.bg, borderLeft: `4px solid ${b.border}` }} />{b.label}</button>))}
            {s.box && <button type="button" className="w-full rounded-lg bg-panel py-1.5 text-sm font-bold" onClick={() => { c().lift("box").run(); setMenu(""); }}>Bỏ khung</button>}
          </div>)}
      </span>
      <Btn title="Xoá định dạng" on={() => c().unsetAllMarks().clearNodes().run()}>⌫</Btn>
      {s.table && (
        <div className="flex w-full flex-wrap gap-1 border-t border-black/5 pt-1.5 text-xs">
          {([["+ Hàng", () => c().addRowAfter().run()], ["+ Cột", () => c().addColumnAfter().run()], ["− Hàng", () => c().deleteRow().run()], ["− Cột", () => c().deleteColumn().run()], ["Gộp ô", () => c().mergeOrSplit().run()], ["Hàng tiêu đề", () => c().toggleHeaderRow().run()], ["Xoá bảng", () => c().deleteTable().run()]] as [string, () => void][]).map(([l, f]) => (
            <button key={l} type="button" onMouseDown={(e) => e.preventDefault()} onClick={f} className="rounded-full bg-panel px-2.5 py-1 font-bold">{l}</button>))}
        </div>)}
    </div>
  );
}

/** Trình soạn thảo trực quan kiểu Google Docs, có chế độ sửa mã HTML. Giữ nguyên các khối đặc biệt của bài cũ. */
export function RichEditor({ value, onChange, onUpload, snippets }: {
  value: string; onChange: (html: string) => void; onUpload: (f: File) => Promise<string>; snippets: { label: string; html: string }[];
}) {
  const [mode, setMode] = useState<"visual" | "html">("visual");
  const last = useRef(value);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener" } } }),
      TextStyle, Color, FontFamily, FontSize, BackgroundColor,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({ placeholder: "Bắt đầu viết nội dung bài…" }),
      CharacterCount,
      HtmlBlock, Box, TextBox, InlineEl, KeepAttrs, SiteImage,
    ],
    content: value,
    editorProps: { attributes: { class: "prose-bo3 min-h-[420px] px-4 py-5 outline-none sm:px-6", spellcheck: "true", lang: "vi" } },
    onUpdate: ({ editor: e }) => { const html = e.getHTML(); last.current = html; onChange(html); },
    immediatelyRender: false,
  });

  // Đồng bộ khi nội dung đổi từ ngoài (mở bài khác, sửa ở chế độ HTML)
  useEffect(() => {
    if (editor && value !== last.current) { last.current = value; editor.commands.setContent(value, { emitUpdate: false }); }
  }, [value, editor]);

  const words = editor?.storage.characterCount?.words?.() ?? 0;
  return (
    <div className="rounded-2xl border border-black/15 bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-black/10 px-2 py-1.5">
        <div className="flex rounded-full bg-panel p-0.5 text-xs font-bold">
          {(["visual", "html"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-full px-3 py-1 ${mode === m ? "bg-deep text-white" : "text-deep"}`}>{m === "visual" ? "Trực quan" : "Mã HTML"}</button>))}
        </div>
        <div className="flex flex-wrap gap-1">
          {snippets.map((sn) => (
            <button key={sn.label} type="button" onMouseDown={(e) => e.preventDefault()}
              onClick={() => (mode === "visual" ? editor?.chain().focus().insertContent(sn.html).run() : onChange(value + sn.html))}
              className="rounded-full bg-panel px-2.5 py-1 text-xs font-bold text-deep">{sn.label}</button>))}
        </div>
        <span className="ml-auto text-xs text-soft">{words} từ · khoảng {Math.max(1, Math.round(words / 220))} phút đọc</span>
      </div>
      {mode === "visual" ? (
        <>{editor && <Toolbar editor={editor} onUpload={onUpload} />}<EditorContent editor={editor} /></>
      ) : (
        <textarea aria-label="Mã HTML" value={value} onChange={(e) => onChange(e.target.value)} rows={20}
          className="w-full rounded-b-2xl bg-paper p-3.5 font-mono text-[13px] leading-relaxed outline-none" />
      )}
    </div>
  );
}

/** Thu nhỏ ảnh về tối đa 1400px, xuất WebP chất lượng 82% để bài viết tải nhanh; chỉ giữ bản gốc nếu đã là WebP rất nhẹ. */
export async function shrinkImage(file: File, max = 1400, watermark: string | null = null): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.type === "image/webp" && file.size < 120_000 && !watermark) return file;
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
  const ctx = cv.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  if (watermark && Math.min(cv.width, cv.height) >= 200) drawWatermark(ctx, cv.width, cv.height, watermark);
  const webp = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("Không nén được ảnh"))), "image/webp", 0.82));
  return scale === 1 && !watermark && webp.size >= file.size ? file : webp;
}

/** In dấu ấn vào ảnh: chữ trắng có bóng mờ ở góc dưới phải, cỡ chữ theo kích thước ảnh. */
export function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number, text: string): void {
  const size = Math.max(14, Math.round(Math.min(w, h) * 0.045));
  const pad = Math.round(size * 0.8);
  ctx.save();
  ctx.font = `700 ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
  ctx.textAlign = "right"; ctx.textBaseline = "bottom";
  ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = Math.round(size * 0.35); ctx.shadowOffsetY = 1;
  ctx.fillStyle = "rgba(255,255,255,.88)";
  ctx.fillText(text, w - pad, h - pad);
  ctx.restore();
}
