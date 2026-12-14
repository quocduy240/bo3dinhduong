// src/worker/modules/contact/domain/verification.ts
import { CONTACT_TOPICS, type ContactRevealRequest } from "@shared/duyvo";

/** Người đọc chưa qua bước xác thực (thông báo hiển thị được cho người dùng). */
export class ContactVerificationError extends Error {
  constructor(message: string) { super(message); this.name = "ContactVerificationError"; }
}
/** Tính năng giao lưu đang tắt hoặc chưa điền thông tin liên hệ. */
export class ContactDisabledError extends Error {
  constructor() { super("Mục giao lưu với Duy Vo đang tạm đóng"); this.name = "ContactDisabledError"; }
}

const WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"] as const;

export interface Challenge { question: string; answer: string }

/** Câu hỏi cộng hai số viết bằng chữ: người đọc trả lời bằng số. `rand` truyền vào để kiểm thử được. */
export function makeChallenge(rand: () => number): Challenge {
  const a = 1 + Math.floor(rand() * 9);
  const b = 1 + Math.floor(rand() * 9);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return { question: `${cap(WORDS[a]!)} cộng ${WORDS[b]} bằng mấy? (ghi bằng số)`, answer: String(a + b) };
}

export const MIN_FILL_MS = 8_000;
export const MAX_AGE_MS = 30 * 60_000;

/**
 * Các bước xác thực người thật có nhu cầu (quy tắc thuần, không mạng):
 * ô bẫy trống, đủ thời gian điền, chưa hết hạn, trả lời đúng câu hỏi, có tên, có nhu cầu viết rõ ràng, đồng ý gửi thông tin.
 */
export function verifyContactRequest(req: ContactRevealRequest, challenge: { answer: string; issuedAt: number }, now: number): void {
  if (req.website.trim() !== "") throw new ContactVerificationError("Không xác thực được yêu cầu");
  const age = now - challenge.issuedAt;
  if (age < MIN_FILL_MS) throw new ContactVerificationError("Bạn điền nhanh quá, vui lòng đọc lại và gửi sau vài giây");
  if (age > MAX_AGE_MS) throw new ContactVerificationError("Câu hỏi xác thực đã hết hạn, vui lòng tải câu hỏi mới");
  if (req.answer.trim() !== challenge.answer) throw new ContactVerificationError("Câu trả lời xác thực chưa đúng");
  const name = req.name.trim();
  if (name.length < 2 || name.length > 60) throw new ContactVerificationError("Vui lòng ghi tên (2 đến 60 ký tự)");
  if (!(req.topic in CONTACT_TOPICS)) throw new ContactVerificationError("Vui lòng chọn chủ đề");
  const msg = req.message.trim();
  if (msg.length < 30) throw new ContactVerificationError("Vui lòng mô tả nhu cầu rõ hơn (ít nhất 30 ký tự)");
  if (msg.length > 1000) throw new ContactVerificationError("Nội dung tối đa 1000 ký tự");
  if ((msg.match(/https?:\/\//gi) ?? []).length > 1) throw new ContactVerificationError("Nội dung không được chứa nhiều đường dẫn");
  if (new Set(msg.replace(/\s/g, "")).size < 8) throw new ContactVerificationError("Vui lòng mô tả nhu cầu rõ hơn");
  if (!req.consent) throw new ContactVerificationError("Vui lòng đồng ý gửi thông tin cho Duy Vo");
}
