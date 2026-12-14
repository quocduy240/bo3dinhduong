import { describe, expect, it } from "vitest";
import { STATIC_PAGES } from "../../src/worker/modules/seo/http/prerender";

describe("SEO trang tĩnh", () => {
  it("có đủ trang chủ, bản đồ kiến thức, thư viện, video, sơ đồ", () => {
    expect(Object.keys(STATIC_PAGES).sort()).toEqual(["/", "/cach-bien-soan", "/giao-luu", "/kien-thuc", "/so-do", "/tai-tro", "/thu-vien-tai-lieu", "/video"]);
  });
  it("mô tả đủ dài để Google hiển thị, không có từ ngữ công dụng chữa bệnh", () => {
    for (const p of Object.values(STATIC_PAGES)) {
      expect(p.description.length).toBeGreaterThan(70);
      expect(p.description.length).toBeLessThanOrEqual(230);
      expect(p.description.toLowerCase()).not.toMatch(/chữa bệnh|điều trị|phòng bệnh|mua/);
    }
  });
});

import { FAQ } from "../../src/shared/faq";
describe("Hỏi đáp nhanh", () => {
  it("không gán công dụng chữa bệnh cho sản phẩm", () => {
    for (const f of FAQ) expect((f.q + f.a).toLowerCase()).not.toMatch(/chữa khỏi|giúp điều trị|trị bệnh được|phòng ngừa bệnh|giảm cân|tăng cân/);
  });
});
