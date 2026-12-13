import { describe, expect, it } from "vitest";
import { parseYoutubeFeed } from "../../src/worker/modules/videos/infrastructure/youtubeRssFeed";

const xml = `<feed><entry><yt:videoId>I596NoA8_0Q</yt:videoId><title>Tảo xoắn &amp; dinh dưỡng</title>
<published>2024-04-11T00:00:00+00:00</published><media:group><media:description>13:55 tảo</media:description></media:group></entry>
<entry><yt:videoId>bad</yt:videoId><title>x</title></entry></feed>`;

describe("parseYoutubeFeed", () => {
  it("đọc video hợp lệ, giải mã ký tự, bỏ id sai", () => {
    expect(parseYoutubeFeed(xml)).toEqual([
      { youtubeId: "I596NoA8_0Q", title: "Tảo xoắn & dinh dưỡng", description: "13:55 tảo", publishedAt: "2024-04-11T00:00:00+00:00" },
    ]);
  });
});
