import { useEffect, useRef, useState } from "react";

export type ViewerImage = { src: string; alt: string };

/** Ảnh bản lớn (nếu có) nằm ở /media/img/lon/<tên>; không có thì giữ ảnh đang hiển thị. */
const largeOf = (src: string) => src.replace(/\/media\/img\/(?!lon\/)/, "/media/img/lon/");

/**
 * Xem ảnh toàn màn hình: chạm để phóng to/thu nhỏ, kéo để xem từng góc nhãn,
 * vuốt ngang hoặc mũi tên để chuyển ảnh, Esc hoặc nút X để đóng.
 */
export function ImageViewer({ images, index, onClose, onIndex }: { images: ViewerImage[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const img = images[index]!;
  const [src, setSrc] = useState(img.src);
  const [zoom, setZoom] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setSrc(img.src); setZoom(false);
    const big = largeOf(img.src);
    if (big === img.src) return;
    const pre = new Image();
    pre.onload = () => setSrc(big);
    pre.src = big;
  }, [img.src]);

  useEffect(() => {
    const go = (d: number) => onIndex((index + d + images.length) % images.length);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [index, images.length, onClose, onIndex]);

  const go = (d: number) => onIndex((index + d + images.length) % images.length);
  const toggleZoom = (e: React.MouseEvent<HTMLImageElement>) => {
    const el = box.current; if (!el) return;
    const rx = e.nativeEvent.offsetX / e.currentTarget.clientWidth, ry = e.nativeEvent.offsetY / e.currentTarget.clientHeight;
    setZoom((z) => !z);
    if (!zoom) requestAnimationFrame(() => { el.scrollLeft = rx * el.scrollWidth - el.clientWidth / 2; el.scrollTop = ry * el.scrollHeight - el.clientHeight / 2; });
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Xem ảnh" className="fixed inset-0 z-[60] flex flex-col bg-black/95 text-white">
      <div className="flex items-center gap-3 p-3 text-sm">
        <span className="opacity-80">{index + 1}/{images.length}</span>
        <span className="line-clamp-1 flex-1 opacity-80">{img.alt}</span>
        <button onClick={onClose} aria-label="Đóng" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-xl">✕</button>
      </div>
      <div ref={box} className="relative flex-1 overflow-auto"
        onTouchStart={(e) => { const t = e.touches[0]!; touch.current = { x: t.clientX, y: t.clientY }; }}
        onTouchEnd={(e) => {
          const s = touch.current; touch.current = null; if (!s || zoom || images.length < 2) return;
          const t = e.changedTouches[0]!; const dx = t.clientX - s.x;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(t.clientY - s.y)) go(dx < 0 ? 1 : -1);
        }}>
        <div className={zoom ? "w-[220%] md:w-[160%]" : "flex h-full items-center justify-center p-2"}>
          <img src={src} alt={img.alt} decoding="async" onClick={toggleZoom}
            className={zoom ? "block w-full cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain"} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 p-3 text-xs opacity-80">
        {images.length > 1 ? <button onClick={() => go(-1)} className="rounded-full bg-white/15 px-4 py-2 text-base">‹ Trước</button> : <span />}
        <span>{zoom ? "Kéo để xem, chạm để thu nhỏ" : "Chạm vào ảnh để phóng to"}</span>
        {images.length > 1 ? <button onClick={() => go(1)} className="rounded-full bg-white/15 px-4 py-2 text-base">Sau ›</button> : <span />}
      </div>
    </div>
  );
}
