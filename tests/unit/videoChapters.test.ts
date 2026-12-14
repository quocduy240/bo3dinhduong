// tests/unit/videoChapters.test.ts
import { describe, expect, it } from "vitest";
import { parseChapters, parseExpanded, timeToSeconds, youtubeId } from "../../src/shared/videoChapters";

describe("mốc thời gian video", () => {
  it("đổi giờ phút giây", () => {
    expect(timeToSeconds("06:00")).toBe(360);
    expect(timeToSeconds("1:02:03")).toBe(3723);
    expect(timeToSeconds("6:75")).toBeNull();
  });
  it("đọc dòng mô tả YouTube và dòng có giải thích", () => {
    const c = parseChapters("0:00 Mở đầu\n19:20 | Đạm động vật | Giải thích A\n- thêm ý B\n- 20:05 Mốc phụ C\nnối tiếp\n06:00 - Sáu chức năng");
    expect(c.map((x) => x.seconds)).toEqual([0, 360, 1160]);
    expect(c[1]!.label).toBe("Sáu chức năng");
    expect(c[2]!.detail).toBe("Giải thích A nối tiếp");
    expect(c[2]!.points).toEqual([{ text: "thêm ý B" }, { time: "20:05", seconds: 1205, text: "Mốc phụ C" }]);
  });
  it("bản mở rộng theo mục", () => {
    const s = parseExpanded("Lời dẫn.\n\n## Đông y\nĐoạn 1\ndòng tiếp\n\nĐoạn 2\n## Tây y\nĐoạn 3");
    expect(s).toEqual([
      { heading: "", paragraphs: ["Lời dẫn."] },
      { heading: "Đông y", paragraphs: ["Đoạn 1 dòng tiếp", "Đoạn 2"] },
      { heading: "Tây y", paragraphs: ["Đoạn 3"] },
    ]);
  });
  it("lấy mã video từ mọi kiểu link", () => {
    expect(youtubeId("https://youtu.be/9QM_FRE1FpM?si=fFMdUyff-9F7AK-H")).toBe("9QM_FRE1FpM");
    expect(youtubeId("https://www.youtube.com/watch?v=zVAJ6bPL9Ng&t=60")).toBe("zVAJ6bPL9Ng");
    expect(youtubeId("rr_Erolm_T8")).toBe("rr_Erolm_T8");
    expect(youtubeId("https://example.com")).toBeNull();
  });
});
