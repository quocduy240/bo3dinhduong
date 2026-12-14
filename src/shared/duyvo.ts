// src/shared/duyvo.ts
/** Hợp đồng dữ liệu "Duy Vo": dấu ấn ảnh, tài trợ, giao lưu. Dùng chung API và giao diện. */
export interface WatermarkSettings {
  enabled: boolean;
  /** Chữ hiện trên ảnh, ví dụ "Duy Vo". */
  text: string;
  /** Tự in dấu ấn vào ảnh mới tải lên trong /admin. */
  burnInUploads: boolean;
}

export interface SponsorSettings {
  enabled: boolean;
  bankName: string;
  /** Mã BIN ngân hàng theo NAPAS, Vietcombank = 970436. Dùng để tạo mã VietQR. */
  bankBin: string;
  accountName: string;
  accountNumber: string;
  /** Nội dung chuyển khoản gợi ý (không dấu, tối đa 25 ký tự). */
  transferNote: string;
  paypalEmail: string;
  /** Lời ngỏ hiển thị đầu trang tài trợ. */
  message: string;
}

export interface ContactSettings {
  enabled: boolean;
  /** Riêng tư: chỉ trả về sau khi người đọc qua bước xác thực. */
  zalo: string;
  email: string;
  intro: string;
}

export interface SponsorVideo {
  youtubeId: string;
  title: string;
  /** Nhãn chủ đề, ví dụ "Triết lý sức khoẻ & cân bằng". */
  topic: string;
  /** Dấu ấn nổi bật, ví dụ "151K+ lượt xem · 01/11/2022". */
  highlight: string;
  /** Ví dụ "41:10". */
  duration: string;
  summary: string;
  /** Mỗi dòng "06:00 | Nhãn | Giải thích" (dán được từ mô tả YouTube). */
  chaptersText: string;
  /** Bản mở rộng: "## Tiêu đề" mở mục, đoạn cách nhau dòng trống. */
  expandedText: string;
}

export interface VideoShowcaseSettings {
  enabled: boolean;
  heading: string;
  intro: string;
  /** Mô tả trên thẻ kênh YouTube ở cột phải. */
  channelBlurb: string;
  items: SponsorVideo[];
}

export interface DuyVoSettings {
  watermark: WatermarkSettings;
  sponsor: SponsorSettings;
  contact: ContactSettings;
  videos: VideoShowcaseSettings;
  updatedAt: string;
}

/** Bản công khai: KHÔNG chứa Zalo và email của Duy Vo. */
export interface PublicDuyVoSettings {
  watermark: WatermarkSettings;
  sponsor: SponsorSettings;
  contact: { enabled: boolean; intro: string };
  videos: VideoShowcaseSettings;
}

export const CONTACT_TOPICS = {
  "an-uong": "Ăn uống, thực đơn thực dưỡng",
  "loi-song": "Lối sống, vận động, giấc ngủ",
  "bo-3": "Cách dùng bộ 3 dinh dưỡng",
  "giao-luu": "Giao lưu, chia sẻ kinh nghiệm",
  "hop-tac": "Hợp tác, tài trợ",
} as const;
export type ContactTopic = keyof typeof CONTACT_TOPICS;

export interface ContactChallengeDto { id: string; question: string }

export interface ContactRevealRequest {
  challengeId: string;
  answer: string;
  name: string;
  topic: ContactTopic;
  message: string;
  consent: boolean;
  /** Ô bẫy: người thật để trống. */
  website: string;
}

export interface ContactRevealDto { zalo: string; email: string }

export interface ContactRequestDto { id: number; name: string; topic: ContactTopic; message: string; createdAt: string }
