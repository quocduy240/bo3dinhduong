// src/web/shared/ui/config.ts
export const STORE_URL = "https://thucduongphuctho.net";
export const YT_CHANNEL = "https://www.youtube.com/@quocduy2401";
export const consultUrl = (medium: string) => `${STORE_URL}/?utm_source=bo3dinhduong&utm_medium=${encodeURIComponent(medium)}`;

/** Số điện thoại tư vấn của Thực Dưỡng Phúc Thọ (theo slide giới thiệu bộ 3 của cửa hàng). */
export const CONSULT_PHONES = [
  { name: "Ms Trân", tel: "0767518592", display: "0767.518.592" },
  { name: "Ms Dung", tel: "0858816070", display: "0858.816.070" },
] as const;

