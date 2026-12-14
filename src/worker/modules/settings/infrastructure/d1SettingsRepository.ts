// src/worker/modules/settings/infrastructure/d1SettingsRepository.ts
import type { DuyVoSettings } from "@shared/duyvo";
import type { SettingsRepository } from "../application/ports";

const KEY = "duyvo";

/** Cài đặt lưu thành 1 dòng JSON trong bảng site_settings; mỗi lần lưu ghi audit_log. */
export class D1SettingsRepository implements SettingsRepository {
  constructor(private readonly db: D1Database) {}

  async load(): Promise<Partial<DuyVoSettings> | null> {
    const row = await this.db.prepare("SELECT value FROM site_settings WHERE key = ?").bind(KEY).first<{ value: string }>();
    if (!row) return null;
    try { return JSON.parse(row.value) as Partial<DuyVoSettings>; } catch { return null; }
  }

  async save(settings: DuyVoSettings, actor: string): Promise<void> {
    await this.db.batch([
      this.db.prepare("INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
        .bind(KEY, JSON.stringify(settings), settings.updatedAt),
      this.db.prepare("INSERT INTO audit_log (actor, action, target, detail) VALUES (?, 'settings.update', ?, '')").bind(actor, KEY),
    ]);
  }
}
