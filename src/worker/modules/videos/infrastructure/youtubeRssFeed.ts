import { AppError } from "../../../core/errors";
import type { ChannelFeed, FeedEntry } from "../application/ports";

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
   .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const pick = (xml: string, tag: string) => decode(xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "").trim();

/** Đọc RSS công khai của kênh (15 video mới nhất), không cần API key. */
export function parseYoutubeFeed(xml: string): FeedEntry[] {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, e = ""]) => ({
      youtubeId: pick(e, "yt:videoId"),
      title: pick(e, "title"),
      description: pick(e, "media:description"),
      publishedAt: pick(e, "published"),
    }))
    .filter((v) => /^[\w-]{11}$/.test(v.youtubeId));
}

export class YoutubeRssFeed implements ChannelFeed {
  async fetchLatest(channelId: string): Promise<FeedEntry[]> {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`, {
      cf: { cacheTtl: 900 },
    } as RequestInit);
    if (!res.ok) throw new AppError("UPSTREAM", `YouTube RSS trả về ${res.status}`);
    return parseYoutubeFeed(await res.text());
  }
}
