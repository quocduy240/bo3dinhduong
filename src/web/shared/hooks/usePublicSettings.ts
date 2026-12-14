// src/web/shared/hooks/usePublicSettings.ts
import type { PublicDuyVoSettings } from "@shared/duyvo";
import { useApi } from "./useApi";

/** Cài đặt công khai (dấu ấn, tài trợ, giao lưu): cache trong phiên, đổi trong /admin là có hiệu lực sau tối đa 5 phút. */
export function usePublicSettings() {
  return useApi<PublicDuyVoSettings>("/settings").data;
}

/** Chữ dấu ấn đang bật, hoặc null khi tắt. */
export function useWatermarkText(): string | null {
  const s = usePublicSettings();
  return s?.watermark.enabled && s.watermark.text ? s.watermark.text : null;
}
