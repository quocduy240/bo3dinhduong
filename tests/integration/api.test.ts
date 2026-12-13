import { describe, expect, it, vi } from "vitest";
import { syncChannel } from "../../src/worker/modules/videos/application/syncChannel";
import { listAllVideosForAdmin, updateVideoForAdmin } from "../../src/worker/modules/videos/application/manageVideos";
import { getArticle, listAllArticlesForAdmin } from "../../src/worker/modules/articles/application/useCases";
import type { ArticleRepository } from "../../src/worker/modules/articles/application/ports";
import type { VideoQuery, VideoRecord, VideoRepository } from "../../src/worker/modules/videos/application/ports";
import type { Article } from "../../src/worker/modules/articles/domain/article";
import { safeEqual } from "../../src/worker/core/http/auth";
import { formatSeconds, sanitizePreviewHtml } from "../../src/shared/sanitizePreviewHtml";

/** Clean architecture: kiểm thử nghiệp vụ bằng repository giả trong bộ nhớ, không cần D1 hay mạng. */
const art = (o: Partial<Article>): Article => ({
  id: 1, slug: "spirulina-chlorella", title: "Tảo", excerpt: "", topic: "tao", isPillar: true, contentHtml: "<p>x</p>",
  coverUrl: null, healthSensitive: false, status: "published", updatedAt: "2026-12-13", ...o,
});

const vid = (o: Partial<VideoRecord>): VideoRecord => ({
  youtubeId: "I596NoA8_0Q",
  title: "Tảo xoắn Spirulina",
  description: "",
  publishedAt: "2026-12-01T00:00:00Z",
  topic: "tao",
  isBo3: true,
  nearProductAllowed: true,
  startSeconds: 0,
  status: "published",
  pinned: false,
  ...o,
});

describe("getArticle", () => {
  const videos: VideoQuery = { byTopic: vi.fn(async () => []), latest: vi.fn(async () => []) };
  const repo = (a: Article | null, all: Article[] = a ? [a] : []): ArticleRepository => ({
    list: async () => ({ items: [], nextCursor: null }),
    listAll: async () => all,
    findBySlug: async () => a,
    related: async () => [],
    updatesFor: async () => [],
    upsert: async () => a!,
  });
  it("bài thường: có khối sản phẩm, lấy video được phép cạnh sản phẩm", async () => {
    const r = await getArticle(repo(art({})), videos, "spirulina-chlorella");
    expect(r.showProductBlock).toBe(true);
    expect(videos.byTopic).toHaveBeenCalledWith("tao", 4, { nearProduct: true });
  });
  it("bài nháp → 404", async () => {
    await expect(getArticle(repo(art({ status: "draft" })), videos, "x")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("listAllArticlesForAdmin trả về cả bài nháp lẫn đã đăng", async () => {
    const all = await listAllArticlesForAdmin(
      repo(null, [art({ slug: "bai-nhap", status: "draft", healthSensitive: true }), art({ slug: "bai-dang", status: "published" })]),
    );
    expect(all).toHaveLength(2);
    expect(all[0]).toMatchObject({ slug: "bai-nhap", status: "draft", healthSensitive: true });
    expect(all[1]).toMatchObject({ slug: "bai-dang", status: "published", healthSensitive: false });
  });
});

describe("admin video management", () => {
  const makeRepo = (items: VideoRecord[]): VideoRepository => ({
    byTopic: async () => [],
    latest: async () => [],
    upsertFromFeed: async () => "inserted",
    listAll: async () => items,
    updateByYoutubeId: async (id, patch) => {
      const found = items.find((v) => v.youtubeId === id);
      if (!found) return null;
      return { ...found, ...patch };
    },
  });

  it("liệt kê toàn bộ video (gồm cả pending và hidden)", async () => {
    const list = await listAllVideosForAdmin(makeRepo([vid({ status: "pending" }), vid({ youtubeId: "abc12345678", status: "hidden" })]));
    expect(list.map((v) => v.status)).toEqual(["pending", "hidden"]);
  });

  it("cập nhật chủ đề, ghim, ẩn và mốc giây", async () => {
    const updated = await updateVideoForAdmin(makeRepo([vid({})]), "I596NoA8_0Q", {
      topic: "co",
      pinned: true,
      status: "hidden",
      startSeconds: 125,
    });
    expect(updated).toMatchObject({ topic: "co", pinned: true, status: "hidden", startSeconds: 125 });
  });

  it("báo lỗi VALIDATION khi patch rỗng và NOT_FOUND khi sai youtubeId", async () => {
    const repo = makeRepo([vid({})]);
    await expect(updateVideoForAdmin(repo, "I596NoA8_0Q", {})).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(updateVideoForAdmin(repo, "khongtontai", { pinned: true })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("admin preview sanitizer", () => {
  it("loại bỏ script, event handler nội tuyến và javascript: URL nhưng giữ nội dung hợp lệ", () => {
    const dirty = `<h2 id="a">Tiêu đề</h2><script>alert(1)</script><p onclick="evil()">Văn bản</p><a href="javascript:alert(1)">Link</a>`;
    const clean = sanitizePreviewHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain(`<h2 id="a">Tiêu đề</h2>`);
    expect(clean).toContain("Văn bản");
  });

  it("định dạng giây sang mm:ss", () => {
    expect(formatSeconds(0)).toBe("0:00");
    expect(formatSeconds(835)).toBe("13:55");
    expect(formatSeconds(-5)).toBe("0:00");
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
