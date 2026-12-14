import { useState } from "react";
import { track } from "../api/client";

/** Video chỉ tải iframe khi bấm: trang nhẹ, phát ngay tại chỗ, không rời trang. */
export function LiteYouTube({ id, title, start = 0 }: { id: string; title: string; start?: number }) {
  const [on, setOn] = useState(false);
  const mm = start ? ` · từ phút ${Math.floor(start / 60)}:${String(start % 60).padStart(2, "0")}` : "";
  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
      {on ? (
        <iframe className="absolute inset-0 h-full w-full" title={title} allowFullScreen
          allow="autoplay; encrypted-media; picture-in-picture"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? `&start=${start}` : ""}`} />
      ) : (
        <button className="group absolute inset-0 text-left" aria-label={`Phát video: ${title}`}
          onClick={() => { setOn(true); track("video_play", id); }}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" width="480" height="360" loading="lazy" decoding="async" className="h-full w-full object-cover opacity-85" />
          <span className="absolute inset-0 m-auto grid h-12 w-16 place-items-center rounded-xl bg-[#c4302b] text-white transition group-hover:scale-105">▶</span>
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 p-3 text-sm font-bold text-white">{title}{mm}</span>
        </button>
      )}
    </div>
  );
}
