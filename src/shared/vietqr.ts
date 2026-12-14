// src/shared/vietqr.ts
/**
 * Tạo nội dung mã VietQR (chuẩn EMVCo của NAPAS) để ứng dụng ngân hàng quét và điền sẵn người nhận.
 * Hàm thuần: không mạng, không thư viện. Ảnh QR được vẽ ở giao diện.
 */
export class InvalidVietQrInputError extends Error {
  constructor(reason: string) {
    super(`Thông tin VietQR không hợp lệ: ${reason}`);
    this.name = "InvalidVietQrInputError";
  }
}

export interface VietQrInput { bankBin: string; accountNumber: string; amount?: number; message?: string }

const tlv = (id: string, value: string) => `${id}${String(value.length).padStart(2, "0")}${value}`;

/** CRC-16/CCITT-FALSE (poly 0x1021, khởi tạo 0xFFFF), in hoa 4 ký tự hex. */
export function crc16(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Bỏ dấu tiếng Việt và ký tự lạ: nhiều ngân hàng chỉ nhận nội dung ASCII. */
export function asciiNote(text: string, max = 25): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 ]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function buildVietQr({ bankBin, accountNumber, amount, message }: VietQrInput): string {
  if (!/^\d{6}$/.test(bankBin)) throw new InvalidVietQrInputError("mã BIN ngân hàng phải gồm 6 chữ số");
  if (!/^\d{6,19}$/.test(accountNumber)) throw new InvalidVietQrInputError("số tài khoản phải gồm 6 đến 19 chữ số");
  if (amount !== undefined && (!Number.isInteger(amount) || amount <= 0 || amount > 9_999_999_999)) {
    throw new InvalidVietQrInputError("số tiền phải là số nguyên dương");
  }
  const beneficiary = tlv("00", bankBin) + tlv("01", accountNumber);
  const merchant = tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");
  const note = message ? asciiNote(message) : "";
  const body =
    tlv("00", "01") +
    tlv("01", amount ? "12" : "11") +
    tlv("38", merchant) +
    tlv("53", "704") +
    (amount ? tlv("54", String(amount)) : "") +
    tlv("58", "VN") +
    (note ? tlv("62", tlv("08", note)) : "") +
    "6304";
  return body + crc16(body);
}
