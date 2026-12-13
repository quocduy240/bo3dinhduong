import { normalizeVi } from "@shared/text";

/**
 * Bộ lọc tuân thủ cho văn bản AI soạn (lớp kiểm soát thứ 2, sau kiểm tra định dạng).
 * Chặn từ ngữ gán công dụng chữa/phòng bệnh và tên sản phẩm thương mại trong phần tóm tắt nghiên cứu.
 */
const BANNED = ["chua benh", "chua khoi", "dieu tri", "phong benh", "phong ngua benh", "khoi benh", "thay the thuoc", "dac tri", "than duoc", "100%", "cam ket"];
const PRODUCT_NAMES = ["micro ingredients", "purely inspired", "organic greens", "thuc duong phuc tho"];

export interface ComplianceResult { ok: boolean; reasons: string[] }

export function checkCompliance(...texts: string[]): ComplianceResult {
  const t = normalizeVi(texts.join(" \n "));
  const reasons = [
    ...BANNED.filter((w) => t.includes(w)).map((w) => `Từ ngữ không được dùng: "${w}"`),
    ...PRODUCT_NAMES.filter((w) => t.includes(w)).map((w) => `Không nhắc tên sản phẩm/cửa hàng trong tóm tắt nghiên cứu: "${w}"`),
  ];
  return { ok: reasons.length === 0, reasons };
}
