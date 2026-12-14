import { describe, expect, it } from "vitest";
import {
  STATIC_PAGES,
  buildArticleJsonLd,
  buildVideoListJsonLd,
} from "../../src/worker/modules/seo/http/prerender";

describe("SEO trang tĩnh", () => {
  it("có đủ trang chủ, bản đồ kiến thức, thư viện, video, sơ đồ, lập lịch", () => {
    expect(Object.keys(STATIC_PAGES).sort()).toEqual([
      "/",
      "/cach-bien-soan",
      "/giao-luu",
      "/kien-thuc",
      "/lap-lich",
      "/so-do",
      "/tai-tro",
      "/thu-vien-tai-lieu",
      "/video",
    ]);
  });
  it("mô tả đủ dài để Google hiển thị, không có từ ngữ công dụng chữa bệnh", () => {
    for (const p of Object.values(STATIC_PAGES)) {
      expect(p.description.length).toBeGreaterThan(70);
      expect(p.description.length).toBeLessThanOrEqual(230);
      expect(p.description.toLowerCase()).not.toMatch(/chữa bệnh|điều trị|phòng bệnh|mua/);
    }
  });
});

describe("Schema SEO JSON-LD nâng cao", () => {
  it("tạo Article + BreadcrumbList và gắn thêm HowTo cho bài hướng dẫn dùng bộ 3", () => {
    const schemas = buildArticleJsonLd("https://bo3dinhduong.duyvo.win", {
      slug: "huong-dan-dung-bo-3",
      title: "Hướng dẫn dùng bộ 3 mỗi ngày",
      excerpt: "Lịch làm quen 7 ngày, giờ uống và cách pha ly xanh.",
      updatedAt: "2026-12-01T00:00:00Z",
      topic: "bo3",
      coverUrl: "/media/img/bo3-thuc-te.jpg",
    });
    expect(schemas.map((s) => s["@type"])).toEqual(["Article", "BreadcrumbList", "HowTo"]);
  });

  it("tạo ItemList chứa VideoObject cho trang /video", () => {
    const ld = buildVideoListJsonLd("https://bo3dinhduong.duyvo.win", [
      { youtubeId: "abc123XYZ00", title: "Cách pha ly xanh buổi sáng", publishedAt: "2026-11-10T00:00:00Z" },
    ]);
    expect(ld["@type"]).toBe("ItemList");
    const items = ld["itemListElement"] as { item: Record<string, unknown> }[];
    expect(items).toHaveLength(1);
    expect(items[0]!.item["@type"]).toBe("VideoObject");
    expect(items[0]!.item["thumbnailUrl"]).toBe("https://i.ytimg.com/vi/abc123XYZ00/hqdefault.jpg");
  });
});

import { FAQ } from "../../src/shared/faq";
describe("Hỏi đáp nhanh", () => {
  it("không gán công dụng chữa bệnh cho sản phẩm", () => {
    for (const f of FAQ) expect((f.q + f.a).toLowerCase()).not.toMatch(/chữa khỏi|giúp điều trị|trị bệnh được|phòng ngừa bệnh|giảm cân|tăng cân/);
  });
});
