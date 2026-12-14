// src/worker/modules/settings/application/useCases.ts
import type { DuyVoSettings, PublicDuyVoSettings } from "@shared/duyvo";
import { toPublic, withDefaults } from "../domain/settings";
import type { SettingsRepository } from "./ports";

export async function getSettings(repo: SettingsRepository): Promise<DuyVoSettings> {
  return withDefaults(await repo.load());
}

export async function getPublicSettings(repo: SettingsRepository): Promise<PublicDuyVoSettings> {
  return toPublic(await getSettings(repo));
}

export async function updateSettings(repo: SettingsRepository, input: Omit<DuyVoSettings, "updatedAt">, actor: string, now = new Date()): Promise<DuyVoSettings> {
  const next: DuyVoSettings = { ...input, updatedAt: now.toISOString() };
  await repo.save(next, actor);
  return next;
}
