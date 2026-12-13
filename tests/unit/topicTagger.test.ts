import { describe, expect, it } from "vitest";
import { findStart, tagVideo } from "../../src/worker/modules/videos/domain/topicTagger";

const cfg = {
  tao: ["tảo", "spirulina", "chlorella"], co: ["cỏ lúa mì", "wheatgrass"], greens: ["siêu thực phẩm", "greens"],
  blockNearProduct: ["bệnh", "tiểu đường", "gan"],
};

describe("tagVideo", () => {
  it("gắn chủ đề tảo khi chỉ nhắc tảo", () => {
    expect(tagVideo("Cách dùng Tảo Xoắn Spirulina", "", cfg)).toMatchObject({ topic: "tao", isBo3: true, nearProductAllowed: true });
  });
  it("nhiều nhóm sản phẩm → bo3", () => {
    expect(tagVideo("Bột siêu thực phẩm và bột cỏ lúa mì non", "", cfg).topic).toBe("bo3");
  });
  it("khớp cả khi không dấu", () => {
    expect(tagVideo("Co lua mi non 3 loi ich", "", cfg).topic).toBe("co");
  });
  it("tiêu đề về bệnh: không được đặt cạnh sản phẩm", () => {
    expect(tagVideo("Gan nhiễm mỡ là do đâu", "Bổ sung bột tảo xoắn spirulina", cfg)).toMatchObject({ isBo3: true, nearProductAllowed: false });
  });
  it("video không liên quan → lối sống", () => {
    expect(tagVideo("Thiền Vipassana", "", cfg)).toMatchObject({ topic: "loi-song", isBo3: false });
  });
});

describe("findStart", () => {
  it("lấy mốc giây trên dòng có từ khoá", () => {
    expect(findStart("00:00 Mở đầu\n13:55 Bộ ba dinh dưỡng: tảo xoắn, cỏ lúa mì", ["tảo"])).toBe(835);
  });
  it("hỗ trợ h:mm:ss", () => {
    expect(findStart("1:02:03 Spirulina", ["spirulina"])).toBe(3723);
  });
  it("không có mốc → 0", () => {
    expect(findStart("Không có mốc", ["tảo"])).toBe(0);
  });
});
