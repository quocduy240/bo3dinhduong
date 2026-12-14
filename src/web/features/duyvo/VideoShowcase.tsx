// src/web/features/duyvo/VideoShowcase.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import type { VideoShowcaseSettings } from "@shared/duyvo";
import { parseChapters, parseExpanded, type VideoChapter } from "@shared/videoChapters";
import { track } from "../../shared/api/client";
import { YT_CHANNEL } from "../../shared/ui/config";

const FALLBACK_TITLE = "Video của Duy Vo trên kênh @quocduy2401";
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

function YtIcon({ size = 18 }: { size?: number }) {
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9l5.8 3.1z" /></svg>;
}

/** Ảnh bìa: thử bản lớn maxresdefault, không có thì lùi về hqdefault. */
function Thumb({ id, className, big = false }: { id: string; className: string; big?: boolean }) {
  const [src, setSrc] = useState(`https://i.ytimg.com/vi/${id}/${big ? "maxresdefault" : "mqdefault"}.jpg`);
  useEffect(() => setSrc(`https://i.ytimg.com/vi/${id}/${big ? "maxresdefault" : "mqdefault"}.jpg`), [id, big]);
  return <img src={src} alt="" loading="lazy" className={className}
    onError={() => { const fb = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; if (src !== fb) setSrc(fb); }} />;
}

/** Màn hình rộng (lg): mới bật khung phát nổi, trên điện thoại giữ tại chỗ để không che thanh điều hướng. */
function useWide() {
  const [wide, setWide] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/**
 * Thư viện video Duy Vo trên trang tài trợ (đặc tả "Thư viện video kênh @quocduy2401"):
 * khung phát tải lười, lưới tua nhanh, mốc chi tiết mở/thu từng mục hoặc toàn bộ,
 * danh sách video và thẻ kênh ở cột phải, khung phát nổi khi cuộn qua (màn hình rộng).
 * Nội dung sửa trong /admin (tab Duy Vo).
 */
export function VideoShowcase({ data }: { data: VideoShowcaseSettings }) {
  const items = data.items;
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [start, setStart] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [activeSec, setActiveSec] = useState<number | null>(null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [inView, setInView] = useState(true);
  const [pipClosed, setPipClosed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const wide = useWide();

  const v = items[idx];
  const chapters = useMemo(() => (v ? parseChapters(v.chaptersText) : []), [v]);
  const extra = useMemo(() => (v ? parseExpanded(v.expandedText) : []), [v]);

  // Mặc định mở sẵn mốc đầu tiên để người đọc thấy ngay phần mở rộng
  useEffect(() => { setOpen(new Set(chapters[0] ? [chapters[0].seconds] : [])); }, [chapters]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e!.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!v) return null;
  const title = v.title || FALLBACK_TITLE;
  const pip = playing && !inView && wide && !pipClosed;

  const toStage = () => {
    const r = stage.current?.getBoundingClientRect();
    if (r && (r.top < 64 || r.bottom > innerHeight)) stage.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const seek = (seconds: number, chapter?: number) => {
    setStart(seconds); setPlaying(true); setNonce((n) => n + 1); setPipClosed(false);
    setActiveSec(chapter ?? seconds);
    if (chapter !== undefined) setOpen((o) => new Set(o).add(chapter));
    track("video_play", `tai-tro:${v.youtubeId}:${seconds}`);
    toStage();
  };
  const pick = (i: number) => {
    if (i === idx) return;
    setIdx(i); setStart(0); setActiveSec(null); setNonce((n) => n + 1);
    // Đang xem thì phát luôn video mới; chưa xem thì hiện ảnh bìa sẵn sàng phát
    if (playing) track("video_play", `tai-tro:${items[i]!.youtubeId}:0`);
    toStage();
  };
  const toggle = (s: number) => setOpen((o) => { const n = new Set(o); if (n.has(s)) n.delete(s); else n.add(s); return n; });
  const allOpen = chapters.length > 0 && chapters.every((c) => open.has(c.seconds));
  const current = playing ? [...chapters].reverse().find((c) => c.seconds <= (activeSec ?? start)) : undefined;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 md:py-16" aria-labelledby="video-duyvo">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-wide text-leaf">Kênh YouTube @quocduy2401</p>
          <h2 id="video-duyvo" className="mt-1 text-2xl font-extrabold leading-tight text-deep sm:text-3xl">{data.heading || "Những bài chia sẻ tâm huyết từ kênh Duy Vo"}</h2>
          {data.intro && <p className="mt-2 text-[#2C2A26]/80">{data.intro}</p>}
        </div>
        <a href={YT_CHANNEL} {...ext} onClick={() => track("video_play", "tai-tro:channel-top")}
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-[10px] border border-[#3d635b] px-4 py-2.5 text-sm font-bold text-[#2b4943] hover:bg-[#e9f0ee]"><YtIcon />Xem kênh @quocduy2401 ↗</a>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-12">
        {/* CỘT TRÁI (hàng 1): khung phát + thông tin video */}
        <div className="min-w-0 lg:col-span-8 lg:row-start-1">
          <div ref={stage} className="relative aspect-video scroll-mt-20 overflow-hidden rounded-2xl bg-[#1B4332] shadow-xl">
            <div className={pip ? "fixed bottom-4 left-4 z-40 w-80 overflow-hidden rounded-2xl border-2 border-[#D97706] bg-black shadow-2xl" : "absolute inset-0"}>
              {pip && (
                <div className="flex items-center gap-2 bg-[#1B4332] px-2.5 py-1.5 text-[11px] text-white">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#D97706]" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{title}</span>
                  <button type="button" onClick={() => stage.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="px-1 text-white/80 hover:text-white" title="Về khung phát chính" aria-label="Về khung phát chính">⤢</button>
                  <button type="button" onClick={() => setPipClosed(true)} className="px-1 text-white/80 hover:text-white" title="Đóng khung nổi" aria-label="Đóng khung nổi">×</button>
                </div>
              )}
              <div className={pip ? "relative aspect-video" : "relative h-full"}>
                {playing ? (
                  <iframe key={`${v.youtubeId}-${start}-${nonce}`} className="absolute inset-0 h-full w-full border-0" title={title} allowFullScreen
                    allow="autoplay; encrypted-media; picture-in-picture"
                    src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&rel=0&start=${start}`} />
                ) : (
                  <button type="button" onClick={() => seek(start)} className="group absolute inset-0 text-left" aria-label={`Phát video: ${title}`}>
                    <Thumb id={v.youtubeId} big className="h-full w-full object-cover" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
                    {v.topic && <span className="absolute left-3 top-3 max-w-[60%] truncate rounded-full bg-[#1B4332]/90 px-3 py-1 text-xs font-bold text-white">{v.topic}</span>}
                    {v.duration && <span className="absolute right-3 top-3 rounded-md bg-black/75 px-2 py-0.5 text-xs font-bold tabular-nums text-white">{v.duration}</span>}
                    <span className="absolute inset-0 m-auto grid h-[68px] w-[68px] place-items-center rounded-full bg-[#D97706] text-white shadow-lg transition group-hover:scale-[1.06] group-hover:bg-[#B45309] sm:h-[76px] sm:w-[76px]">
                      <svg aria-hidden width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
                    </span>
                    <span className="absolute inset-x-0 bottom-0 p-3 text-xs text-white/90 sm:p-4 sm:text-sm">Bấm phát video hoặc chọn mốc thời gian bên dưới để tua thẳng đến phần bạn quan tâm</span>
                  </button>
                )}
              </div>
            </div>
            {pip && <div className="absolute inset-0 grid place-items-center text-sm text-white/80">Video đang phát ở khung nổi góc dưới</div>}
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {v.topic && <span className="rounded-full bg-[#1B4332] px-2.5 py-1 text-white">{v.topic}</span>}
              {v.duration && <span className="rounded-full bg-[#faf7f2] px-2.5 py-1 tabular-nums text-[#2b4943] ring-1 ring-[#E4DEC9]">⏱ {v.duration}</span>}
              {v.highlight && <span className="rounded-full bg-[#faf7f2] px-2.5 py-1 text-[#2b4943] ring-1 ring-[#E4DEC9]">{v.highlight}</span>}
              <a href={`https://www.youtube.com/watch?v=${v.youtubeId}`} {...ext} className="text-[#3d635b] underline">Mở trên YouTube ↗</a>
            </div>
            <h3 className="mt-2 text-xl font-extrabold leading-snug text-deep sm:text-[22px]">{title}</h3>
            {v.summary && <p className="mt-2 text-[15px] text-[#2C2A26]/80">{v.summary}</p>}
          </div>
        </div>

        {/* CỘT PHẢI: danh sách video + thẻ kênh; điện thoại: danh sách ngay dưới khung phát, thẻ kênh cuối khối */}
        <aside className="min-w-0 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:self-start lg:sticky lg:top-20" aria-label="Danh sách video tuyển chọn">
          <p className="text-xs font-bold uppercase tracking-[.12em] text-[#3d635b]">Video tuyển chọn ({items.length})</p>
          <ul className="-mx-4 mt-2 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {items.map((it, i) => {
              const on = i === idx;
              return (
                <li key={`${it.youtubeId}-${i}`} className="w-72 shrink-0 snap-start lg:w-auto">
                  <button type="button" onClick={() => pick(i)} aria-current={on}
                    className={`flex w-full gap-3 rounded-xl border p-2 text-left transition hover:border-[#6b8e4e] ${on ? "border-[#6b8e4e] bg-[#e9f0ee]" : "border-[#E4DEC9] bg-white"}`}>
                    <span className="relative w-28 shrink-0 overflow-hidden rounded-lg bg-[#1B4332]">
                      <Thumb id={it.youtubeId} className="aspect-video w-full object-cover" />
                      {it.duration && <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-[10px] font-bold tabular-nums text-white">{it.duration}</span>}
                    </span>
                    <span className="min-w-0">
                      <b className="line-clamp-2 text-sm leading-snug text-[#2C2A26]">{it.title || FALLBACK_TITLE}</b>
                      {it.topic && <span className="mt-0.5 block truncate text-xs text-[#3d635b]">{it.topic}</span>}
                      {on && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#1B4332] px-2 py-0.5 text-[10px] font-bold text-white"><span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />Đang mở</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 hidden lg:block"><ChannelCard data={data} /></div>
        </aside>

        {/* CỘT TRÁI (hàng 2): tua nhanh + bản mở rộng */}
        <div className="min-w-0 lg:col-span-8 lg:row-start-2">

          {chapters.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-[.12em] text-[#3d635b]">Phân đoạn tua nhanh · bấm để xem đúng mốc</p>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {chapters.map((c) => {
                  const on = current?.seconds === c.seconds;
                  return (
                    <button key={c.seconds} type="button" onClick={() => { seek(c.seconds, c.seconds); }}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left text-sm transition hover:border-[#6b8e4e] ${on ? "border-[#6b8e4e] bg-[#e9f0ee]" : "border-[#E4DEC9] bg-white"}`}>
                      <span className="shrink-0 rounded-md border border-[#E4DEC9] bg-[#faf7f2] px-1.5 py-0.5 font-bold tabular-nums text-[#2b4943]">{c.time}</span>
                      <span className="font-semibold leading-snug text-[#2C2A26]">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {chapters.length > 0 && (
            <div ref={details} className="mt-6 rounded-2xl border border-[#E4DEC9] bg-[#faf7f2] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-deep">Bản mở rộng nội dung theo timeline</h3>
                <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(chapters.map((c) => c.seconds)))}
                  className="rounded-full border border-[#3d635b] px-3 py-1 text-xs font-bold text-[#2b4943] hover:bg-white">{allOpen ? "Thu gọn tất cả" : "Mở rộng toàn bộ timeline"}</button>
              </div>
              <ol className="mt-3 divide-y divide-[#E4DEC9]">
                {chapters.map((c) => <ChapterItem key={c.seconds} c={c} open={open.has(c.seconds)} active={current?.seconds === c.seconds}
                  onToggle={() => toggle(c.seconds)} onSeek={(s) => seek(s, c.seconds)} />)}
              </ol>
              {extra.length > 0 && (
                <div className="mt-4 space-y-3 border-t border-[#E4DEC9] pt-4 text-[15px]">
                  {extra.map((s, i) => (
                    <div key={i}>{s.heading && <h4 className="font-bold text-deep">{s.heading}</h4>}{s.paragraphs.map((p, j) => <p key={j} className="mt-1 text-[#2C2A26]/85">{p}</p>)}</div>
                  ))}
                </div>
              )}
              <p className="mt-4 rounded-xl bg-white p-3 text-sm text-[#2C2A26]/85">
                Muốn nghe thêm các chuyên đề sâu hơn về sức khoẻ và phòng bệnh?{" "}
                <a href={YT_CHANNEL} {...ext} className="font-bold text-[#B45309] underline">Mở toàn bộ thư viện trên @quocduy2401 →</a>
              </p>
            </div>
          )}
        </div>

        <div className="min-w-0 lg:hidden"><ChannelCard data={data} /></div>
      </div>
      <p className="mt-5 text-xs text-[#2C2A26]/70">Nội dung video là chia sẻ kinh nghiệm và quan điểm cá nhân của Duy Vo, không thay cho chẩn đoán và điều trị của bác sĩ. Đang dùng thuốc thì không tự ý ngưng, hãy trao đổi với bác sĩ điều trị.</p>
    </section>
  );
}

function ChapterItem({ c, open, active, onToggle, onSeek }: { c: VideoChapter; open: boolean; active: boolean; onToggle: () => void; onSeek: (s: number) => void }) {
  const id = `ch-${c.seconds}`;
  const oneLine = c.detail || c.points[0]?.text || "";
  return (
    <li className={`py-3 ${active ? "-mx-2 rounded-xl bg-white px-2" : ""}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id} className="flex w-full items-start gap-3 text-left">
        <span className={`mt-0.5 shrink-0 rounded-md border px-1.5 py-0.5 text-sm font-bold tabular-nums ${active ? "border-[#6b8e4e] bg-[#e9f0ee] text-[#1B4332]" : "border-[#E4DEC9] bg-white text-[#2b4943]"}`}>{c.time}</span>
        <span className="min-w-0 flex-1">
          <b className="block leading-snug text-deep">{c.label}</b>
          {!open && oneLine && <span className="mt-0.5 line-clamp-1 text-sm text-[#2C2A26]/70">{oneLine}</span>}
        </span>
        <span aria-hidden className={`mt-1 text-[#3d635b] transition ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <div id={id} className="mt-2 pl-[3.6rem] text-[15px] text-[#2C2A26]">
          {c.detail && <p>{c.detail}</p>}
          {c.points.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {c.points.map((p, i) => (
                <li key={i} className="flex gap-2">
                  {p.seconds !== undefined ? (
                    <button type="button" onClick={() => onSeek(p.seconds!)} className="h-fit shrink-0 rounded bg-[#faf7f2] px-1 text-xs font-bold tabular-nums text-[#B45309] ring-1 ring-[#E4DEC9] hover:bg-white" title={`Tua đến ${p.time}`}>{p.time}</button>
                  ) : <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6b8e4e]" />}
                  <span className="text-[#2C2A26]/90">{p.text}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => onSeek(c.seconds)} className="mt-3 rounded-full bg-[#1B4332] px-3 py-1.5 text-xs font-bold text-white hover:brightness-110">▶ Tua video đến {c.time}</button>
        </div>
      )}
    </li>
  );
}

function ChannelCard({ data }: { data: VideoShowcaseSettings }) {
  return (
    <div className="rounded-2xl border border-[#E4DEC9] bg-[#faf7f2] p-4">
      <div className="flex items-center gap-3">
        <img src="/media/img/duy-vo-chan-dung.jpg" alt="Duy Vo" width="320" height="320" loading="lazy" className="h-12 w-12 rounded-full object-cover ring-2 ring-white" />
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-[#3d635b]">Kênh YouTube chính thức</p>
          <b className="block truncate text-deep">Duy Vo (@quocduy2401)</b>
        </div>
      </div>
      {data.channelBlurb && <p className="mt-3 text-sm text-[#2C2A26]/85">{data.channelBlurb}</p>}
      <a href={YT_CHANNEL} {...ext} onClick={() => track("video_play", "tai-tro:channel")}
        className="mt-3 flex items-center justify-center gap-2 rounded-[10px] bg-[#D97706] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#B45309]"><YtIcon />Xem thêm video trên kênh Duy Vo ↗</a>
      <a href={`${YT_CHANNEL}?sub_confirmation=1`} {...ext} onClick={() => track("video_play", "tai-tro:subscribe")}
        className="mt-2 flex items-center justify-center rounded-[10px] border border-[#3d635b] px-4 py-2 text-sm font-bold text-[#2b4943] hover:bg-white">Đăng ký theo dõi kênh</a>
    </div>
  );
}
