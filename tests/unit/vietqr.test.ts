// tests/unit/vietqr.test.ts
import { describe, expect, it } from "vitest";
import { asciiNote, buildVietQr, crc16, InvalidVietQrInputError } from "../../src/shared/vietqr";

describe("VietQR", () => {
  it("CRC-16/CCITT-FALSE đúng giá trị chuẩn", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
  it("khớp mã mẫu công khai (Techcombank, mã tĩnh)", () => {
    expect(buildVietQr({ bankBin: "970407", accountNumber: "9602091996" }))
      .toBe("00020101021138540010A00000072701240006970407011096020919960208QRIBFTTA53037045802VN630434A0");
  });
  it("mã có số tiền là mã động (12) và kèm nội dung không dấu", () => {
    const q = buildVietQr({ bankBin: "970436", accountNumber: "0071000629172", amount: 100000, message: "Tài trợ Duy Vo" });
    expect(q).toContain("010212");
    expect(q).toContain("5406100000");
    expect(q).toContain("0814Tai tro Duy Vo");
    expect(q.slice(-4)).toBe(crc16(q.slice(0, -4)));
  });
  it("bỏ dấu và cắt nội dung", () => {
    expect(asciiNote("Đồng hành cùng Duy Vo!!!", 25)).toBe("Dong hanh cung Duy Vo");
  });
  it("báo lỗi miền khi thông tin sai", () => {
    expect(() => buildVietQr({ bankBin: "97", accountNumber: "0071000629172" })).toThrow(InvalidVietQrInputError);
    expect(() => buildVietQr({ bankBin: "970436", accountNumber: "abc" })).toThrow(InvalidVietQrInputError);
    expect(() => buildVietQr({ bankBin: "970436", accountNumber: "0071000629172", amount: -5 })).toThrow(InvalidVietQrInputError);
  });
});
