// src/shared/consult.ts
/** Tư vấn theo nhu cầu: hàm thuần, dùng chung cho giao diện và kiểm thử. */
export type ConsultIntent = "bao-gia" | "chon-san-pham" | "lieu-the-trang" | "thuc-don" | "dang-dung-thuoc";

export class InvalidPhoneError extends Error {
  constructor(tel: string) {
    super(`Số điện thoại Zalo không hợp lệ: "${tel}"`);
    this.name = "InvalidPhoneError";
  }
}

export interface IntentDef {
  label: string;
  hint: string;
  /** Câu hỏi được chép sẵn để bà con dán vào khung chat Zalo. */
  question: string;
  /** Lời nhắc an toàn hiện trước khi mở Zalo (nếu có). */
  caution?: string;
}

const OPENING = "Chào Thực Dưỡng Phúc Thọ, tôi đọc trang Chăm sóc sức khoẻ chủ động của Duy Vo.";

export const INTENTS: Record<ConsultIntent, IntentDef> = {
  "bao-gia": {
    label: "Hỏi giá hôm nay",
    hint: "Giá theo từng đợt hàng nhập về",
    question: `${OPENING} Tôi muốn hỏi giá hôm nay của [bộ 3 / tảo / cỏ lúa mì / Organic Greens] và cách nhận biết hàng chính hãng khi nhận hàng.`,
  },
  "chon-san-pham": {
    label: "Chọn sản phẩm phù hợp",
    hint: "Nên bắt đầu với món nào trong bộ 3",
    question: `${OPENING} Tôi muốn được tư vấn nên bắt đầu với sản phẩm nào. Tôi [tuổi] tuổi, mục tiêu của tôi là [ăn thêm rau xanh / tăng năng lượng / ...].`,
  },
  "lieu-the-trang": {
    label: "Hỏi liều hợp thể trạng",
    hint: "Bao nhiêu, uống lúc nào, tuần đầu ra sao",
    question: `${OPENING} Tôi muốn hỏi liều và giờ uống hợp với thể trạng. Tôi [tuổi] tuổi, cân nặng [..] kg, thường ăn sáng lúc [..] giờ.`,
  },
  "thuc-don": {
    label: "Xin thực đơn thực dưỡng",
    hint: "Gợi ý bữa ăn, lối sống hằng ngày",
    question: `${OPENING} Tôi muốn được gợi ý thực đơn thực dưỡng đơn giản cho gia đình [..] người, thường nấu [bữa trưa / bữa tối].`,
  },
  "dang-dung-thuoc": {
    label: "Đang dùng thuốc hoặc mang thai",
    hint: "Kiểm tra trước khi dùng",
    question: `${OPENING} Tôi đang [dùng thuốc ... / mang thai / cho con bú] và muốn hỏi trước khi dùng sản phẩm.`,
    caution: "Bà con hãy hỏi bác sĩ đang điều trị trước. Tư vấn viên cửa hàng không thay được ý kiến bác sĩ.",
  },
};

const ALL: readonly ConsultIntent[] = ["bao-gia", "chon-san-pham", "lieu-the-trang", "thuc-don", "dang-dung-thuoc"];

/** Bài thuộc nhóm vấn đề sức khoẻ (healthSensitive) chỉ được mời tư vấn thực đơn, lối sống. */
export function intentsFor(ctx: { healthSensitive: boolean }): ConsultIntent[] {
  return ctx.healthSensitive ? ["thuc-don"] : [...ALL];
}

export function zaloUrl(tel: string): string {
  if (!/^0\d{9}$/.test(tel)) throw new InvalidPhoneError(tel);
  return `https://zalo.me/${tel}`;
}

/** Nhãn đo lường gọn: "<ý định>:<vị trí>", cắt còn 120 ký tự theo giới hạn API. */
export function consultLabel(intent: ConsultIntent, medium: string): string {
  return `${intent}:${medium}`.slice(0, 120);
}
