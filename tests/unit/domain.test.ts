import { describe, expect, it } from "vitest";
import { canShowProductBlock, readingMinutes } from "../../src/worker/modules/articles/domain/article";
import { normalizeVi, slugify } from "../../src/shared/text";

describe("article domain", () => {
  it("bài vấn đề sức khoẻ không có khối sản phẩm", () => {
    expect(canShowProductBlock({ healthSensitive: true, topic: "loi-song" })).toBe(false);
    expect(canShowProductBlock({ healthSensitive: false, topic: "tao" })).toBe(true);
  });
  it("ước tính phút đọc, tối thiểu 1", () => {
    expect(readingMinutes("<p>ngắn</p>")).toBe(1);
    expect(readingMinutes(`<p>${"chữ ".repeat(2200)}</p>`)).toBe(10);
  });
  it("slug tiếng Việt", () => {
    expect(slugify("Cỏ lúa mì non: cẩm nang!")).toBe("co-lua-mi-non-cam-nang");
    expect(normalizeVi("Đậu ĐỎ")).toBe("dau do");
  });
});
