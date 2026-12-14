import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { VideoDto } from "@shared/contracts";
import { normalizeVi } from "@shared/text";
import type { VideoChapter } from "@shared/videoChapters";
import { track } from "../../shared/api/client";
import { useApi } from "../../shared/hooks/useApi";
import { usePublicDiagrams } from "../../shared/hooks/usePublicDiagrams";
import { usePublicSettings } from "../../shared/hooks/usePublicSettings";
import { useSeo } from "../../shared/hooks/useSeo";
import { YT_CHANNEL } from "../../shared/ui/config";
import { ImageViewer } from "../../shared/ui/ImageViewer";
import { VideoShowcase } from "../duyvo/VideoShowcase";
import {
  VIDEO_TOPIC_META,
  formatVideoDate,
  formatVideoTime,
  getVideoGuide,
  getVideoTopicLabel,
} from "./videoGuides";

type TopicFilter = keyof typeof VIDEO_TOPIC_META;
const FILTER_ORDER: TopicFilter[] = ["all", "bo3", "tao", "co", "greens"];
const EXT = { target: "_blank", rel: "noopener noreferrer" } as const;

function YtIcon({ size = 16 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <path
        fill="currentColor"
        d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9l5.8 3.1z"
      />
    </svg>
  );
}

function VideoThumb({
  id,
  alt = "",
  big = false,
  eager = false,
  className = "",
}: {
  id: string;
  alt?: string;
  big?: boolean;
  eager?: boolean;
  className?: string;
}) {
  const initial = `https://i.ytimg.com/vi/${id}/${big ? "maxresdefault" : "mqdefault"}.jpg`;
  const [src, setSrc] = useState(initial);
  useEffect(() => setSrc(initial), [initial]);

  return (
    <img
      src={src}
      alt={alt}
      width={big ? 1280 : 320}
      height={big ? 720 : 180}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      referrerPolicy="no-referrer"
      onError={() => {
        const fb = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        if (src !== fb) setSrc(fb);
      }}
      className={className}
    />
  );
}

function useWideDesktop() {
  const [wide, setWide] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia("(min-width: 1024px)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const onChange = () => setWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return wide;
}

function ChannelSidebarCard({ blurb }: { blurb?: string }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-4">
      <div className="flex items-center gap-3">
        <img
          src="/media/img/duy-vo-chan-dung.jpg"
          alt="Duy Vo"
          width="48"
          height="48"
          loading="lazy"
          decoding="async"
          className="h-12 w-12 rounded-full object-cover ring-2 ring-panel"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold text-leaf">Kênh YouTube chính thức</p>
          <p className="truncate font-extrabold text-deep">Duy Vo (@quocduy2401)</p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-soft">
        {blurb ||
          "Hàng trăm video chia sẻ miễn phí về trải nghiệm dùng Bộ 3 dinh dưỡng xanh, thực dưỡng hiện đại và chăm sóc sức khoẻ chủ động."}
      </p>
      <div className="mt-3.5 flex flex-col gap-2">
        <a
          href={YT_CHANNEL}
          {...EXT}
          onClick={() => track("video_play", "video-page:channel")}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#B45309]"
        >
          <YtIcon />
          <span>Xem toàn bộ kênh Duy Vo ↗</span>
        </a>
        <a
          href={`${YT_CHANNEL}?sub_confirmation=1`}
          {...EXT}
          onClick={() => track("video_play", "video-page:subscribe")}
          className="flex items-center justify-center rounded-xl border border-deep/25 px-4 py-2 text-sm font-bold text-deep transition hover:bg-panel"
        >
          Đăng ký theo dõi kênh
        </a>
      </div>
    </div>
  );
}

function TimelineAccordion({
  chapters,
  activeSeconds,
  onSeek,
}: {
  chapters: VideoChapter[];
  activeSeconds: number | null;
  onSeek: (sec: number) => void;
}) {
  const [openSet, setOpenSet] = useState<Set<number>>(
    () => new Set(chapters[0] ? [chapters[0].seconds] : []),
  );

  useEffect(() => {
    setOpenSet(new Set(chapters[0] ? [chapters[0].seconds] : []));
  }, [chapters]);

  const allOpen = chapters.length > 0 && chapters.every((c) => openSet.has(c.seconds));
  const toggle = (sec: number) =>
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(sec)) next.delete(sec);
      else next.add(sec);
      return next;
    });

  return (
    <div className="mt-5 space-y-4">
      <div>
        <p className="text-xs font-bold text-leaf">Phân đoạn tua nhanh · bấm để xem đúng mốc</p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {chapters.map((c) => {
            const on = activeSeconds === c.seconds;
            return (
              <button
                key={c.seconds}
                type="button"
                onClick={() => {
                  setOpenSet((prev) => new Set(prev).add(c.seconds));
                  onSeek(c.seconds);
                }}
                className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left text-sm transition ${
                  on
                    ? "border-deep bg-panel"
                    : "border-black/10 bg-white hover:border-deep/35"
                }`}
              >
                <span className="shrink-0 rounded-md bg-paper px-1.5 py-0.5 text-xs font-bold tabular-nums text-deep ring-1 ring-black/10">
                  {c.time}
                </span>
                <span className="font-semibold leading-snug text-ink">{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-black/10 bg-panel/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-deep">Mốc nội dung chi tiết theo timeline</h3>
          <button
            type="button"
            onClick={() => setOpenSet(allOpen ? new Set() : new Set(chapters.map((c) => c.seconds)))}
            className="text-xs font-bold text-leaf underline-offset-4 hover:underline"
          >
            {allOpen ? "Thu gọn tất cả" : "Mở rộng toàn bộ"}
          </button>
        </div>
        <ol className="mt-2 divide-y divide-black/10">
          {chapters.map((c) => {
            const isOpen = openSet.has(c.seconds);
            return (
              <li key={c.seconds} className="py-2.5">
                <button
                  type="button"
                  onClick={() => toggle(c.seconds)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span className="mt-0.5 shrink-0 rounded bg-white px-1.5 py-0.5 text-xs font-bold tabular-nums text-deep ring-1 ring-black/10">
                    {c.time}
                  </span>
                  <span className="min-w-0 flex-1 font-bold leading-snug text-deep">{c.label}</span>
                  <span aria-hidden="true" className={`text-soft transition ${isOpen ? "rotate-180" : ""}`}>
                    ▾
                  </span>
                </button>
                {isOpen && (
                  <div className="mt-2 pl-12 text-sm leading-relaxed text-ink/90">
                    {c.detail && <p>{c.detail}</p>}
                    {c.points.length > 0 && (
                      <ul className="mt-1.5 space-y-1">
                        {c.points.map((p, i) => (
                          <li key={i} className="flex gap-2">
                            {p.seconds !== undefined ? (
                              <button
                                type="button"
                                onClick={() => onSeek(p.seconds!)}
                                className="h-fit shrink-0 rounded bg-white px-1 text-xs font-bold tabular-nums text-[#B45309] ring-1 ring-black/10"
                              >
                                {p.time}
                              </button>
                            ) : (
                              <span aria-hidden="true" className="text-leaf">
                                ·
                              </span>
                            )}
                            <span>{p.text}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <button
                      type="button"
                      onClick={() => onSeek(c.seconds)}
                      className="mt-2.5 rounded-full bg-deep px-3 py-1 text-xs font-bold text-white"
                    >
                      ▶ Tua video đến {c.time}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function VideosPage() {
  useSeo(
    "Video Duy Vo về bộ 3",
    "Video dùng sản phẩm thật, cách pha, cách dùng tảo, cỏ lúa mì non, siêu thực phẩm và các bài chia sẻ chuyên sâu có mốc thời gian.",
  );
  const { data, error } = useApi<VideoDto[]>("/videos/latest?limit=24");
  const settings = usePublicSettings();
  const { matchDiagram } = usePublicDiagrams();

  const [searchParams] = useSearchParams();
  const initialVideoParam = searchParams.get("v");

  const [topic, setTopic] = useState<TopicFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialVideoParam);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (initialVideoParam) {
      setTopic("all");
      setSelectedId(initialVideoParam);
    }
  }, [initialVideoParam]);
  const [playStart, setPlayStart] = useState(0);
  const [playNonce, setPlayNonce] = useState(0);
  const [activeChapterSec, setActiveChapterSec] = useState<number | null>(null);
  const [inView, setInView] = useState(true);
  const [pipClosed, setPipClosed] = useState(false);
  const [zoomDiagram, setZoomDiagram] = useState<{ src: string; alt: string } | null>(null);
  const [diagramExpanded, setDiagramExpanded] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const wide = useWideDesktop();

  const counts = useMemo(() => {
    const map: Record<TopicFilter, number> = { all: 0, bo3: 0, tao: 0, co: 0, greens: 0 };
    for (const v of data ?? []) {
      map.all += 1;
      if (v.topic in map) map[v.topic as TopicFilter] += 1;
    }
    return map;
  }, [data]);

  const filtered = useMemo(() => {
    const nq = normalizeVi(query.trim());
    return (data ?? []).filter((v) => {
      if (topic !== "all" && v.topic !== topic) return false;
      if (!nq) return true;
      const g = getVideoGuide(v);
      return normalizeVi(`${v.title} ${g.summary} ${g.keyPoints.join(" ")} ${getVideoTopicLabel(v.topic)}`).includes(
        nq,
      );
    });
  }, [data, topic, query]);

  const activeVideo = useMemo(() => {
    if (filtered.length === 0) return null;
    if (selectedId) {
      const hit = filtered.find((v) => v.youtubeId === selectedId);
      if (hit) return hit;
    }
    return filtered[0] ?? null;
  }, [filtered, selectedId]);

  const activeGuide = useMemo(() => (activeVideo ? getVideoGuide(activeVideo) : null), [activeVideo]);

  const activeDiagram = useMemo(() => {
    if (!activeVideo) return null;
    const topicKeywords: Record<string, string[]> = {
      tao: ["spirulina", "chlorella", "tao"],
      co: ["co lua mi", "wheatgrass"],
      greens: ["organic greens", "sieu thuc pham", "greens"],
      bo3: ["lich uong", "bo 3", "huong dan dung"],
    };
    const safeId = activeVideo.youtubeId.toLowerCase().replace(/[^a-z0-9-]/g, "");
    return matchDiagram({
      slugs: [`video-${safeId}`, safeId],
      keywords: topicKeywords[activeVideo.topic] ?? topicKeywords.bo3,
    });
  }, [activeVideo, matchDiagram]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [activeVideo?.youtubeId]);

  const scrollToStage = () => {
    const r = stageRef.current?.getBoundingClientRect();
    if (r && (r.top < 72 || r.bottom > window.innerHeight)) {
      stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const selectAndPlay = (video: VideoDto, opts?: { startAt?: number; autoPlay?: boolean }) => {
    const startSec = opts?.startAt ?? video.startSeconds ?? 0;
    const shouldPlay = opts?.autoPlay ?? true;
    setSelectedId(video.youtubeId);
    setPlayStart(startSec);
    setActiveChapterSec(startSec > 0 ? startSec : null);
    setPipClosed(false);
    if (shouldPlay) {
      setPlaying(true);
      setPlayNonce((n) => n + 1);
      track("video_play", `video-page:${video.youtubeId}:${startSec}`);
    } else {
      setPlaying(false);
    }
    scrollToStage();
  };

  const seekCurrent = (seconds: number) => {
    if (!activeVideo) return;
    setPlayStart(seconds);
    setPlaying(true);
    setPlayNonce((n) => n + 1);
    setActiveChapterSec(seconds);
    setPipClosed(false);
    track("video_play", `video-page:${activeVideo.youtubeId}:${seconds}`);
    scrollToStage();
  };

  const showShowcase = Boolean(settings?.videos.enabled && settings.videos.items.length > 0);
  const pip = playing && !inView && wide && !pipClosed && Boolean(activeVideo);

  return (
    <main className="pb-16">
      {/* Phần mở đầu biên tập */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:pt-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-wider text-leaf">
              Kênh YouTube @quocduy2401 · Tự động đồng bộ video mới
            </p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-deep [text-wrap:balance] sm:text-4xl">
              Video Duy Vo dùng sản phẩm thật
            </h1>
            <p className="mt-2.5 text-[16px] leading-relaxed text-soft">
              Tổng hợp video hướng dẫn cách pha, lịch dùng hằng ngày và chia sẻ thực tế về tảo xoắn, cỏ lúa mì non, Organic Greens cùng các bài nói chuyện chuyên sâu có mốc thời gian.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {showShowcase && (
              <a
                href="#chuyen-de-sau"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm font-bold text-deep transition hover:border-deep/40"
              >
                <span>Chuyên đề dài có timeline ↓</span>
              </a>
            )}
            <a
              href={YT_CHANNEL}
              {...EXT}
              onClick={() => track("video_play", "video-page:channel-top")}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-deep px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              <YtIcon />
              <span>Theo dõi @quocduy2401 ↗</span>
            </a>
          </div>
        </div>

        {/* Thanh lọc chủ đề & tìm kiếm */}
        <div className="mt-6 flex flex-col gap-3 border-t border-black/10 pt-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {FILTER_ORDER.map((k) => {
              const active = topic === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setTopic(k);
                    setSelectedId(null);
                    setPlaying(false);
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-deep text-white"
                      : "border border-black/12 bg-white text-ink hover:border-deep/35"
                  }`}
                >
                  {VIDEO_TOPIC_META[k].label}
                  {data ? (
                    <span className={`ml-1.5 tabular-nums text-xs ${active ? "text-white/80" : "text-soft"}`}>
                      ({counts[k]})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="w-full md:max-w-xs">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm video, cách pha, từ khoá…"
              aria-label="Tìm kiếm video"
              className="w-full rounded-xl border border-black/15 bg-white px-4 py-2.5 text-[15px] placeholder:text-soft/75 focus:border-deep focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Khung rạp phát video chính + Danh sách phát bên phải (học hỏi cấu trúc /tai-tro) */}
      <section className="mx-auto mt-6 max-w-6xl px-4" aria-label="Khung phát video Bộ 3">
        {error && (
          <div className="rounded-2xl border border-[#c46818]/30 bg-[#fff6ec] p-5 text-sm text-[#9a4d09]">
            Không tải được danh sách video lúc này. Vui lòng thử tải lại trang.
          </div>
        )}

        {!data && !error && (
          <div className="grid gap-6 lg:grid-cols-12" aria-busy="true">
            <div className="space-y-4 lg:col-span-8">
              <div className="aspect-video animate-pulse rounded-2xl bg-black/8" />
              <div className="h-32 animate-pulse rounded-2xl bg-black/5" />
            </div>
            <div className="space-y-3 lg:col-span-4">
              <div className="h-20 animate-pulse rounded-xl bg-black/6" />
              <div className="h-20 animate-pulse rounded-xl bg-black/6" />
              <div className="h-20 animate-pulse rounded-xl bg-black/6" />
            </div>
          </div>
        )}

        {data && filtered.length === 0 && (
          <div className="rounded-2xl border border-black/10 bg-white p-8 text-center">
            <p className="text-base font-bold text-deep">Không có video khớp bộ lọc hiện tại</p>
            <p className="mt-1 text-sm text-soft">Thử xoá từ khoá hoặc xem lại toàn bộ danh sách video Bộ 3.</p>
            <button
              type="button"
              onClick={() => {
                setTopic("all");
                setQuery("");
                setSelectedId(null);
              }}
              className="mt-4 rounded-full bg-deep px-5 py-2 text-sm font-bold text-white"
            >
              Hiện tất cả video
            </button>
          </div>
        )}

        {activeVideo && activeGuide && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* CỘT TRÁI: Khung phát + Nội dung chi tiết video đang chọn */}
            <div className="min-w-0 lg:col-span-8">
              <div
                ref={stageRef}
                className="relative aspect-video scroll-mt-20 overflow-hidden rounded-2xl bg-[#16452a] shadow-lg"
              >
                <div
                  className={
                    pip
                      ? "fixed bottom-4 left-4 z-40 w-80 overflow-hidden rounded-2xl border-2 border-[#D97706] bg-black shadow-2xl"
                      : "absolute inset-0"
                  }
                >
                  {pip && (
                    <div className="flex items-center gap-2 bg-[#16452a] px-2.5 py-1.5 text-[11px] text-white">
                      <span className="min-w-0 flex-1 truncate font-semibold">{activeVideo.title}</span>
                      <button
                        type="button"
                        onClick={() => stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                        className="px-1 text-white/85 hover:text-white"
                        title="Về khung phát chính"
                        aria-label="Về khung phát chính"
                      >
                        ⤢
                      </button>
                      <button
                        type="button"
                        onClick={() => setPipClosed(true)}
                        className="px-1 text-white/85 hover:text-white"
                        title="Đóng khung nổi"
                        aria-label="Đóng khung nổi"
                      >
                        ×
                      </button>
                    </div>
                  )}

                  <div className={pip ? "relative aspect-video" : "relative h-full"}>
                    {playing ? (
                      <iframe
                        key={`${activeVideo.youtubeId}-${playStart}-${playNonce}`}
                        className="absolute inset-0 h-full w-full border-0"
                        title={activeVideo.title}
                        allowFullScreen
                        allow="autoplay; encrypted-media; picture-in-picture"
                        src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1&rel=0${
                          playStart > 0 ? `&start=${playStart}` : ""
                        }`}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => selectAndPlay(activeVideo, { startAt: activeVideo.startSeconds, autoPlay: true })}
                        className="group absolute inset-0 text-left"
                        aria-label={`Phát video: ${activeVideo.title}`}
                      >
                        <VideoThumb
                          id={activeVideo.youtubeId}
                          big
                          eager
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/20" />
                        <span className="absolute inset-0 m-auto grid h-[68px] w-[68px] place-items-center rounded-full bg-[#D97706] text-white shadow-xl transition duration-200 group-hover:scale-[1.07] group-hover:bg-[#B45309] sm:h-[76px] sm:w-[76px]">
                          <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5.5v13l11-6.5z" />
                          </svg>
                        </span>
                        <span className="absolute inset-x-0 bottom-0 p-4 text-xs font-medium text-white/95 sm:text-sm">
                          {activeVideo.startSeconds > 0
                            ? `Bấm phát ngay tại mốc gợi ý ${formatVideoTime(activeVideo.startSeconds)} — hoặc chọn mốc khác bên dưới`
                            : "Bấm phát ngay tại chỗ không rời trang — hoặc chọn video khác ở danh sách bên cạnh"}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {pip && (
                  <div className="absolute inset-0 grid place-items-center text-sm text-white/80">
                    Video đang phát ở khung nổi góc dưới
                  </div>
                )}
              </div>

              {/* Khối thông tin chi tiết video đang chọn */}
              <div className="mt-4 rounded-2xl border border-black/10 bg-white p-5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-soft">
                  <span className="font-bold text-leaf">{getVideoTopicLabel(activeVideo.topic)}</span>
                  {formatVideoDate(activeVideo.publishedAt) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Đăng ngày {formatVideoDate(activeVideo.publishedAt)}</span>
                    </>
                  )}
                  {activeVideo.startSeconds > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums font-semibold text-[#B45309]">
                        Mốc gợi ý {formatVideoTime(activeVideo.startSeconds)}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <a
                    href={`https://www.youtube.com/watch?v=${activeVideo.youtubeId}${
                      activeVideo.startSeconds > 0 ? `&t=${activeVideo.startSeconds}s` : ""
                    }`}
                    {...EXT}
                    className="font-semibold text-deep underline-offset-4 hover:underline"
                  >
                    Mở trên YouTube ↗
                  </a>
                </div>

                <h2 className="mt-2 text-xl font-extrabold leading-snug text-deep sm:text-2xl">
                  {activeVideo.title}
                </h2>
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink/85">{activeGuide.summary}</p>

                {/* Mốc thời gian tự phân tích nếu mô tả YouTube có timestamp */}
                {activeGuide.chapters.length > 0 && (
                  <TimelineAccordion
                    chapters={activeGuide.chapters}
                    activeSeconds={activeChapterSec}
                    onSeek={seekCurrent}
                  />
                )}

                {/* Điểm chính trọng tâm & bài đọc đối chiếu */}
                <div className="mt-5 rounded-xl bg-panel/70 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-deep">Nội dung trọng tâm trong video</h3>
                    <span className="text-xs text-soft">Phù hợp: {activeGuide.audience}</span>
                  </div>
                  <ol className="mt-3 space-y-2 text-sm leading-relaxed text-ink/90">
                    {activeGuide.keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-0.5 shrink-0 font-bold tabular-nums text-leaf">0{i + 1}.</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-black/8 pt-3.5">
                    {activeVideo.startSeconds > 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => seekCurrent(activeVideo.startSeconds)}
                          className="rounded-full bg-deep px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
                        >
                          ▶ Phát từ mốc {formatVideoTime(activeVideo.startSeconds)}
                        </button>
                        <button
                          type="button"
                          onClick={() => seekCurrent(0)}
                          className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-deep transition hover:border-deep/40"
                        >
                          Xem từ đầu (00:00)
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => seekCurrent(0)}
                        className="rounded-full bg-deep px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
                      >
                        {playing ? "▶ Phát lại từ đầu" : "▶ Phát video ngay"}
                      </button>
                    )}

                    <Link
                      to={activeGuide.relatedArticle.to}
                      className="ml-auto text-sm font-bold text-leaf underline-offset-4 hover:underline"
                    >
                      Đọc bài: {activeGuide.relatedArticle.label} →
                    </Link>
                  </div>
                </div>

                {/* Sơ đồ / Infographic tóm tắt nhanh video (tự động đồng bộ từ mermaid.duyvo.win) */}
                {activeDiagram && activeDiagram.hasPng && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-black/10 bg-[#FBF9F5]">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-leaf">
                          Sơ đồ tóm tắt nhanh · {activeDiagram.engine === "infographic" ? "Infographic" : "Mermaid"}
                        </p>
                        <p className="truncate text-sm font-extrabold text-deep">{activeDiagram.title}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setDiagramExpanded((v) => !v)}
                          className="rounded-lg border border-black/15 bg-white px-3 py-1.5 text-deep hover:border-deep/40"
                        >
                          {diagramExpanded ? "Thu gọn" : "Xem sơ đồ tóm tắt"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setZoomDiagram({ src: activeDiagram.embedUrl, alt: activeDiagram.title })
                          }
                          className="rounded-lg bg-deep px-3 py-1.5 text-white"
                        >
                          Phóng to
                        </button>
                      </div>
                    </div>
                    {diagramExpanded && (
                      <div className="border-t border-black/8 bg-white p-3">
                        <img
                          src={activeDiagram.embedUrl}
                          alt={activeDiagram.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onClick={() =>
                            setZoomDiagram({ src: activeDiagram.embedUrl, alt: activeDiagram.title })
                          }
                          className="mx-auto max-h-[460px] w-full cursor-zoom-in rounded-lg object-contain"
                        />
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-soft">
                          <span>Chạm vào sơ đồ để phóng to đọc chi tiết</span>
                          <div className="flex items-center gap-3 font-semibold">
                            <a
                              href={activeDiagram.embedUrl}
                              download={`${activeDiagram.slug}.png`}
                              className="text-deep hover:underline"
                            >
                              Tải ảnh PNG
                            </a>
                            <Link to="/so-do" className="text-leaf hover:underline">
                              Xem kho sơ đồ →
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* CỘT PHẢI: Danh sách phát nhanh + Thẻ kênh Duy Vo */}
            <aside
              className="min-w-0 lg:col-span-4 lg:sticky lg:top-20 lg:self-start"
              aria-label="Danh sách phát video Bộ 3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-bold text-leaf tabular-nums">
                  Danh sách phát · {filtered.length} video
                </p>
                <span className="text-xs text-soft">Bấm để đổi video</span>
              </div>

              <ul className="-mx-4 mt-2.5 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:max-h-[440px] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:px-0 lg:pr-1">
                {filtered.map((v, idx) => {
                  const isCurrent = v.youtubeId === activeVideo.youtubeId;
                  return (
                    <li key={v.youtubeId} className="w-72 shrink-0 snap-start lg:w-auto">
                      <button
                        type="button"
                        onClick={() => selectAndPlay(v, { startAt: v.startSeconds, autoPlay: playing })}
                        aria-current={isCurrent ? "true" : undefined}
                        className={`flex w-full gap-3 rounded-xl border p-2 text-left transition ${
                          isCurrent
                            ? "border-deep bg-panel"
                            : "border-black/10 bg-white hover:border-deep/35"
                        }`}
                      >
                        <span className="relative w-28 shrink-0 overflow-hidden rounded-lg bg-[#16452a]">
                          <VideoThumb
                            id={v.youtubeId}
                            className="aspect-video w-full object-cover"
                          />
                          {v.startSeconds > 0 && (
                            <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                              {formatVideoTime(v.startSeconds)}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-semibold text-soft tabular-nums">
                            {String(idx + 1).padStart(2, "0")} · {getVideoTopicLabel(v.topic)}
                          </span>
                          <b className="mt-0.5 line-clamp-2 block text-sm leading-snug text-deep">
                            {v.title}
                          </b>
                          {isCurrent && (
                            <span className="mt-1 inline-block text-[11px] font-bold text-leaf">
                              Đang mở ở khung chính
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 hidden lg:block">
                <ChannelSidebarCard blurb={settings?.videos.channelBlurb} />
              </div>
            </aside>
          </div>
        )}
      </section>

      {/* Lưới thư mục toàn bộ video Bộ 3 để duyệt nhanh */}
      {data && filtered.length > 1 && (
        <section
          aria-label="Toàn bộ video Bộ 3 theo bộ lọc"
          className="mx-auto mt-12 max-w-6xl border-t border-black/10 px-4 pt-10"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-leaf">Duyệt nhanh toàn bộ danh mục</p>
              <h2 className="mt-1 text-2xl font-extrabold text-deep">
                {VIDEO_TOPIC_META[topic].label}{" "}
                <span className="tabular-nums text-lg font-bold text-soft">({filtered.length})</span>
              </h2>
              <p className="mt-1 text-sm text-soft">{VIDEO_TOPIC_META[topic].shortDesc}</p>
            </div>
            <Link
              to={VIDEO_TOPIC_META[topic].articleTo}
              className="text-sm font-bold text-leaf underline-offset-4 hover:underline"
            >
              {VIDEO_TOPIC_META[topic].articleLabel} →
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((v) => {
              const guide = getVideoGuide(v);
              const isCurrent = activeVideo?.youtubeId === v.youtubeId;
              const dateStr = formatVideoDate(v.publishedAt);
              return (
                <article
                  key={v.youtubeId}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition ${
                    isCurrent ? "border-deep ring-2 ring-deep/15" : "border-black/10 hover:border-deep/35"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectAndPlay(v, { startAt: v.startSeconds, autoPlay: true })}
                    className="relative aspect-video w-full overflow-hidden bg-[#16452a] text-left"
                    aria-label={`Phát video: ${v.title}`}
                  >
                    <VideoThumb
                      id={v.youtubeId}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <span className="absolute inset-0 m-auto grid h-12 w-12 place-items-center rounded-full bg-[#D97706]/95 text-white shadow-md transition duration-200 group-hover:scale-110 group-hover:bg-[#B45309]">
                      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5.5v13l11-6.5z" />
                      </svg>
                    </span>
                    {v.startSeconds > 0 && (
                      <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                        Từ {formatVideoTime(v.startSeconds)}
                      </span>
                    )}
                  </button>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-soft">
                      <span className="font-bold text-leaf">{getVideoTopicLabel(v.topic)}</span>
                      {dateStr && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{dateStr}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 text-[16px] font-extrabold leading-snug text-deep">
                      <button
                        type="button"
                        onClick={() => selectAndPlay(v, { startAt: v.startSeconds, autoPlay: true })}
                        className="text-left hover:underline"
                      >
                        {v.title}
                      </button>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-soft">{guide.summary}</p>

                    <div className="mt-auto pt-4">
                      <div className="flex items-center justify-between gap-2 border-t border-black/6 pt-3 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => selectAndPlay(v, { startAt: v.startSeconds, autoPlay: true })}
                          className="text-deep hover:text-leaf"
                        >
                          {isCurrent ? "Đang mở ở trên ↑" : "Phát tại khung chính ▶"}
                        </button>
                        <a
                          href={`https://www.youtube.com/watch?v=${v.youtubeId}`}
                          {...EXT}
                          className="text-soft hover:text-deep hover:underline"
                        >
                          YouTube ↗
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Thẻ kênh trên điện thoại */}
      <div className="mx-auto mt-8 max-w-6xl px-4 lg:hidden">
        <ChannelSidebarCard blurb={settings?.videos.channelBlurb} />
      </div>

      {/* Các bài chia sẻ dài có timeline chi tiết (đồng bộ trực tiếp với cấu hình trong /admin -> Duy Vo giống trang Tài trợ) */}
      {showShowcase && settings && (
        <div id="chuyen-de-sau" className="mt-12 scroll-mt-16 border-t border-black/10 bg-white/70">
          <VideoShowcase data={settings.videos} />
        </div>
      )}

      {/* Ghi chú minh bạch & liên kết mở rộng */}
      <section className="mx-auto mt-8 max-w-6xl px-4">
        <div className="flex flex-col gap-4 rounded-2xl border border-black/10 bg-panel/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-3xl text-sm leading-relaxed text-soft">
            <b className="text-deep">Lưu ý minh bạch:</b> Các video ghi lại trải nghiệm thực tế và góc nhìn lối sống của Duy Vo, không thay thế chẩn đoán hay chỉ định của bác sĩ. Muốn xem dẫn chứng khoa học gốc cho từng thành phần, mời đọc thêm ở Bản đồ kiến thức hoặc Thư viện tài liệu.
          </p>
          <div className="flex shrink-0 flex-wrap gap-2 text-sm font-bold">
            <Link to="/so-do" className="rounded-full border border-deep/20 bg-white px-4 py-2 text-deep hover:bg-panel">
              Kho sơ đồ
            </Link>
            <Link to="/kien-thuc" className="rounded-full border border-deep/20 bg-white px-4 py-2 text-deep hover:bg-panel">
              Bản đồ kiến thức
            </Link>
            <Link to="/thu-vien-tai-lieu" className="rounded-full bg-deep px-4 py-2 text-white hover:brightness-110">
              Thư viện khoa học
            </Link>
          </div>
        </div>
      </section>

      {zoomDiagram && (
        <ImageViewer
          images={[zoomDiagram]}
          index={0}
          onClose={() => setZoomDiagram(null)}
          onIndex={() => undefined}
        />
      )}
    </main>
  );
}
