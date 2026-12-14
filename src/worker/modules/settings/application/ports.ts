// src/worker/modules/settings/application/ports.ts
import type { DuyVoSettings } from "@shared/duyvo";

export interface SettingsRepository {
  load(): Promise<Partial<DuyVoSettings> | null>;
  save(settings: DuyVoSettings, actor: string): Promise<void>;
}
