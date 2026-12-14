// src/worker/modules/settings/domain/settings.ts
import type { DuyVoSettings, PublicDuyVoSettings } from "@shared/duyvo";

/** Giá trị mặc định an toàn khi D1 chưa có bản ghi: mọi tính năng tắt, không lộ thông tin. */
export const DEFAULT_SETTINGS: DuyVoSettings = {
  watermark: { enabled: false, text: "Duy Vo", burnInUploads: false },
  sponsor: { enabled: false, bankName: "", bankBin: "", accountName: "", accountNumber: "", transferNote: "", paypalEmail: "", message: "" },
  contact: { enabled: false, zalo: "", email: "", intro: "" },
  videos: { enabled: false, heading: "", intro: "", channelBlurb: "", items: [] },
  updatedAt: new Date(0).toISOString(),
};

/** Bản công khai: bỏ Zalo và email của Duy Vo; tắt tính năng nào thì không trả thông tin của tính năng đó. */
export function toPublic(s: DuyVoSettings): PublicDuyVoSettings {
  return {
    watermark: s.watermark,
    sponsor: s.sponsor.enabled ? s.sponsor : { ...DEFAULT_SETTINGS.sponsor },
    contact: { enabled: s.contact.enabled && !!(s.contact.zalo || s.contact.email), intro: s.contact.enabled ? s.contact.intro : "" },
    videos: s.videos.enabled ? s.videos : { ...DEFAULT_SETTINGS.videos },
  };
}

/** Gộp bản lưu với mặc định: thêm trường mới về sau không làm hỏng bản ghi cũ. */
export function withDefaults(partial: Partial<DuyVoSettings> | null): DuyVoSettings {
  if (!partial) return DEFAULT_SETTINGS;
  return {
    watermark: { ...DEFAULT_SETTINGS.watermark, ...partial.watermark },
    sponsor: { ...DEFAULT_SETTINGS.sponsor, ...partial.sponsor },
    contact: { ...DEFAULT_SETTINGS.contact, ...partial.contact },
    videos: { ...DEFAULT_SETTINGS.videos, ...partial.videos, items: (partial.videos?.items ?? []).map((v) => ({ ...v, topic: v.topic ?? "", highlight: v.highlight ?? "" })) },
    updatedAt: partial.updatedAt ?? DEFAULT_SETTINGS.updatedAt,
  };
}
