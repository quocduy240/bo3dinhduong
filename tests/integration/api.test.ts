import { describe, expect, it, vi } from "vitest";
import { syncChannel } from "../../src/worker/modules/videos/application/syncChannel";
import { getArticle } from "../../src/worker/modules/articles/application/useCases";
import type { ArticleRepository } from "../../src/worker/modules/articles/application/ports";
import type { VideoQuery, VideoRepository } from "../../src/worker/modules/videos/application/ports";
import type { Article } from "../../src/worker/modules/articles/domain/article";
import { safeEqual } from "../../src/worker/core/http/auth";

/** Clean architecture: kiểm thử nghiệp vụ bằng repository giả trong bộ nhớ, không cần D1 hay mạng. */
const art = (o: Partial<Article>): Article => ({
  id: 1, slug: "spirulina-chlorella", title: "Tảo", excerpt: "", topic: "tao", isPillar: true, contentHtml: "<p>x</p>",
  coverUrl: null, healthSensitive: false, status: "published", updatedAt: "2026-12-13", ...o,
});

describe("getArticle", () => {
  const videos: VideoQuery = { byTopic: vi.fn(async () => []), latest: vi.fn(async () => []) };
  const repo = (a: Article | null): ArticleRepository => ({
    list: async () => ({ items: [], nextCursor: null }), findBySlug: async () => a, related: async () => [], updatesFor: async () => [], upsert: async () => a!,
  });
  it("bài thường: có khối sản phẩm, lấy video được phép cạnh sản phẩm", async () => {
    const r = await getArticle(repo(art({})), videos, "spirulina-chlorella");
    expect(r.showProductBlock).toBe(true);
    expect(videos.byTopic).toHaveBeenCalledWith("tao", 4, { nearProduct: true });
  });
  it("bài nháp → 404", async () => {
    await expect(getArticle(repo(art({ status: "draft" })), videos, "x")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("syncChannel", () => {
  const cfg = { channelId: "UC" + "a".repeat(22), autoPublish: false, keywords: { tao: "tảo", co: "cỏ lúa mì", greens: "siêu thực phẩm", block: "bệnh" } };
  it("thêm video mới ở trạng thái chờ duyệt khi tắt tự đăng", async () => {
    const saved: unknown[] = [];
    const repo = { upsertFromFeed: async (v: unknown) => { saved.push(v); return "inserted" as const; } } as unknown as VideoRepository;
    const feed = { fetchLatest: async () => [{ youtubeId: "I596NoA8_0Q", title: "Tảo xoắn", description: "", publishedAt: "2024" }] };
    expect(await syncChannel(feed, repo, cfg)).toEqual({ inserted: 1, updated: 0 });
    expect(saved[0]).toMatchObject({ topic: "tao", status: "pending" });
  });
  it("chưa cấu hình mã kênh → bỏ qua, không gọi mạng", async () => {
    const feed = { fetchLatest: vi.fn() };
    const r = await syncChannel(feed, {} as VideoRepository, { ...cfg, channelId: "REPLACE" });
    expect(r).toMatchObject({ inserted: 0 }); expect(feed.fetchLatest).not.toHaveBeenCalled();
  });
});

describe("safeEqual", () => {
  it("so sánh token", async () => {
    expect(await safeEqual("a".repeat(40), "a".repeat(40))).toBe(true);
    expect(await safeEqual("a".repeat(40), "b".repeat(40))).toBe(false);
  });
});
