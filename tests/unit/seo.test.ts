import { describe, expect, it } from "vitest";
import { STATIC_PAGES } from "../../src/worker/modules/seo/http/prerender";

describe("SEO trang tĩnh", () => {
  it("có đủ trang chủ, bản đồ kiến thức, thư viện, video", () => {
    expect(Object.keys(STATIC_PAGES).sort()).toEqual(["/", "/kien-thuc", "/thu-vien-tai-lieu", "/video"]);
  });
  it("mô tả đủ dài để Google hiển thị, không có từ ngữ công dụng chữa bệnh", () => {
    for (const p of Object.values(STATIC_PAGES)) {
      expect(p.description.length).toBeGreaterThan(70);
      expect(p.description.length).toBeLessThanOrEqual(230);
      expect(p.description.toLowerCase()).not.toMatch(/chữa bệnh|điều trị|phòng bệnh|mua/);
    }
  });
});
