// tests/unit/consult.test.ts
import { describe, expect, it } from "vitest";
import { consultLabel, intentsFor, InvalidPhoneError, INTENTS, zaloUrl } from "../../src/shared/consult";

describe("tư vấn theo nhu cầu", () => {
  it("bài vấn đề sức khoẻ chỉ mời tư vấn thực đơn, lối sống", () => {
    expect(intentsFor({ healthSensitive: true })).toEqual(["thuc-don"]);
    expect(intentsFor({ healthSensitive: false })).toHaveLength(5);
  });
  it("câu hỏi không nhắc chữa hay phòng bệnh", () => {
    for (const d of Object.values(INTENTS)) expect(d.question.toLowerCase()).not.toMatch(/chữa|phòng bệnh|điều trị/);
  });
  it("bài vấn đề sức khoẻ không mời hỏi giá sản phẩm", () => {
    expect(intentsFor({ healthSensitive: true })).not.toContain("bao-gia");
  });
  it("lối 'đang dùng thuốc' luôn có lời nhắc hỏi bác sĩ", () => {
    expect(INTENTS["dang-dung-thuoc"].caution).toContain("bác sĩ");
  });
  it("đường dẫn Zalo từ số di động 10 số", () => {
    expect(zaloUrl("0767518592")).toBe("https://zalo.me/0767518592");
    expect(() => zaloUrl("0767.518.592")).toThrow(InvalidPhoneError);
  });
  it("nhãn đo lường không vượt 120 ký tự", () => {
    expect(consultLabel("thuc-don", "x".repeat(200))).toHaveLength(120);
  });
});
