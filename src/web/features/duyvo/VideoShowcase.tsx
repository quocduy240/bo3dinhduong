// src/web/features/duyvo/VideoShowcase.tsx
import { useMemo, useRef, useState } from "react";
import type { VideoShowcaseSettings } from "@shared/duyvo";
import { parseChapters, parseExpanded } from "@shared/videoChapters";
import { track } from "../../shared/api/client";
import { YT_CHANNEL } from "../../shared/ui/config";

const FALLBACK_TITLE = "Video của Duy Vo trên kênh @quocduy2401";

function YtIcon() {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9l5.8 3.1z" /></svg>;
}

/**
 * Thư viện video trên trang tài trợ: một khung phát chính, danh sách video để chuyển,
 * mốc thời gian bấm để tua tới đúng đoạn, và bản mở rộng nội dung theo từng video.
 * Nội dung sửa trong /admin (tab Duy Vo).
 */
export function VideoShowcase({ data }: { data: VideoShowcaseSettings }) {
  const items = data.items;
  const [idx, setIdx] = useState(0);
  const [start, setStart] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [nonce, setNonce] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const v = items[idx];
  const chapters = useMemo(() => (v ? parseChapters(v.chaptersText) : []), [v]);
  const expanded = useMemo(() => (v ? parseExpanded(v.expandedText) : []), [v]);
  if (!v) return null;
  const title = v.title || FALLBACK_TITLE;

  const play = (seconds: number) => {
    setStart(seconds); setPlaying(true); setNonce((n) => n + 1);
    track("video_play", `tai-tro:${v.youtubeId}:${seconds}`);
  };
  const pick = (i: number) => {
    setIdx(i); setStart(0); setPlaying(false);
    stage.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const seek = (seconds: number) => {
    play(seconds);
    stage.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const activeChapter = [...chapters].reverse().find((c) => c.seconds <= start && playing);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10" aria-labelledby="video-duyvo">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-wide text-leaf">Kênh YouTube @quocduy2401</p>
          <h2 id="video-duyvo" className="mt-1 text-2xl font-extrabold text-deep sm:text-3xl">{data.heading || "Duy Vo đang chia sẻ gì"}</h2>
          {data.intro && <p className="mt-2 text-soft">{data.intro}</p>}
        </div>
        <a href={`${YT_CHANNEL}?sub_confirmation=1`} target="_blank" rel="noopener" onClick={() => track("video_play", "tai-tro:channel")}
          className="inline-flex items-center gap-2 rounded-full bg-[#c4302b] px-4 py-2.5 text-sm font-bold text-white hover:brightness-110"><YtIcon />Xem kênh Duy Vo</a>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.65fr_1fr] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div ref={stage} className="relative aspect-video scroll-mt-20 overflow-hidden rounded-3xl bg-black shadow-xl">
            {playing ? (
              <iframe key={`${v.youtubeId}-${start}-${nonce}`} className="absolute inset-0 h-full w-full" title={title} allowFullScreen
                allow="autoplay; encrypted-media; picture-in-picture"
                src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&rel=0&start=${start}`} />
            ) : (
              <button type="button" onClick={() => play(start)} className="group absolute inset-0 text-left" aria-label={`Phát video: ${title}`}>
                <img src={`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <span className="absolute inset-0 m-auto grid h-16 w-20 place-items-center rounded-2xl bg-[#c4302b] text-2xl text-white shadow-lg transition group-hover:scale-105">▶</span>
                <span className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <b className="line-clamp-2 text-base sm:text-lg">{title}</b>
                  {v.duration && <span className="mt-1 inline-block rounded bg-black/60 px-1.5 py-0.5 text-xs">{v.duration}</span>}
                </span>
              </button>
            )}
          </div>

          <div className="mt-4">
            <h3 className="text-xl font-extrabold leading-snug text-deep">{title}</h3>
            {v.summary && <p className="mt-2 text-[15px] text-soft">{v.summary}</p>}
          </div>
        </div>

        {items.length > 1 && (
          <aside className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-20 lg:self-start">
            <p className="text-sm font-bold uppercase tracking-wide text-leaf">Danh sách video ({items.length})</p>
            <ul className="-mx-4 mt-2 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
              {items.map((it, i) => {
                const on = i === idx;
                return (
                  <li key={it.youtubeId} className="w-64 shrink-0 snap-start lg:w-auto">
                    <button type="button" onClick={() => pick(i)} aria-current={on}
                      className={`flex w-full gap-3 rounded-2xl border p-2 text-left transition ${on ? "border-leaf bg-panel" : "border-black/10 bg-white hover:bg-panel"}`}>
                      <span className="relative w-28 shrink-0 overflow-hidden rounded-xl bg-black">
                        <img src={`https://i.ytimg.com/vi/${it.youtubeId}/mqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                        {it.duration && <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-[10px] font-bold text-white">{it.duration}</span>}
                      </span>
                      <span className="min-w-0">
                        <b className="line-clamp-3 text-sm leading-snug text-deep">{it.title || FALLBACK_TITLE}</b>
                        {on && <span className="mt-1 block text-xs font-bold text-leaf">Đang xem</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <a href={YT_CHANNEL} target="_blank" rel="noopener" className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-[#c4302b]/30 bg-white p-3 text-sm font-bold text-[#c4302b] hover:bg-[#fdecea]">
              <YtIcon />Xem thêm video trên kênh Duy Vo →
            </a>
          </aside>
        )}

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">

          {chapters.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-bold uppercase tracking-wide text-leaf">Mốc thời gian · bấm để xem đúng đoạn</p>
              <ol className="mt-2 space-y-2">
                {chapters.map((c) => {
                  const on = activeChapter?.seconds === c.seconds;
                  return (
                    <li key={c.seconds}>
                      <button type="button" onClick={() => seek(c.seconds)}
                        className={`flex w-full gap-3 rounded-2xl border p-3 text-left transition ${on ? "border-leaf bg-panel" : "border-black/10 bg-white hover:bg-panel"}`}>
                        <span className={`h-fit shrink-0 rounded-lg px-2 py-1 font-mono text-sm font-bold ${on ? "bg-leaf text-white" : "bg-deep text-white"}`}>{c.time}</span>
                        <span className="min-w-0">
                          <b className="block text-[15px] leading-snug text-deep">{c.label}</b>
                          {c.detail && <span className="mt-1 block text-sm text-soft">{c.detail}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {expanded.length > 0 && (
            <details className="group mt-5 rounded-3xl border border-black/10 bg-white p-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-extrabold text-deep">
                Bản mở rộng nội dung video
                <span aria-hidden className="text-xl text-leaf transition group-open:rotate-45">+</span>
              </summary>
              <div className="mt-3 space-y-4 text-[15px]">
                {expanded.map((s, i) => (
                  <div key={i}>
                    {s.heading && <h4 className="font-bold text-deep">{s.heading}</h4>}
                    {s.paragraphs.map((p, j) => <p key={j} className="mt-1 text-soft">{p}</p>)}
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

      </div>
      <p className="mt-4 text-xs text-soft">Nội dung video là chia sẻ kinh nghiệm cá nhân của Duy Vo, không thay cho chẩn đoán và điều trị của bác sĩ.</p>
    </section>
  );
}
