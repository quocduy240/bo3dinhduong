// src/worker/modules/contact/application/useCases.ts
import type { ContactChallengeDto, ContactRevealDto, ContactRevealRequest } from "@shared/duyvo";
import type { SettingsRepository } from "../../settings/application/ports";
import { getSettings } from "../../settings/application/useCases";
import { ContactDisabledError, ContactVerificationError, makeChallenge, MAX_AGE_MS, verifyContactRequest } from "../domain/verification";
import type { ChallengeStore, ContactLog } from "./ports";

export interface ContactDeps {
  settings: SettingsRepository;
  challenges: ChallengeStore;
  log: ContactLog;
  newId: () => string;
  rand: () => number;
  now: () => number;
}

async function ensureEnabled(deps: ContactDeps) {
  const s = await getSettings(deps.settings);
  if (!s.contact.enabled || (!s.contact.zalo && !s.contact.email)) throw new ContactDisabledError();
  return s.contact;
}

export async function issueChallenge(deps: ContactDeps): Promise<ContactChallengeDto> {
  await ensureEnabled(deps);
  const { question, answer } = makeChallenge(deps.rand);
  const id = deps.newId();
  await deps.challenges.put(id, { answer, issuedAt: deps.now() }, Math.ceil(MAX_AGE_MS / 1000));
  return { id, question };
}

/** Qua đủ bước xác thực mới trả Zalo và email của Duy Vo; lưu yêu cầu để Duy Vo xem trong /admin. */
export async function revealContact(deps: ContactDeps, req: ContactRevealRequest): Promise<ContactRevealDto> {
  const contact = await ensureEnabled(deps);
  const challenge = await deps.challenges.take(req.challengeId);
  if (!challenge) throw new ContactVerificationError("Câu hỏi xác thực đã hết hạn hoặc đã dùng, vui lòng tải câu hỏi mới");
  verifyContactRequest(req, challenge, deps.now());
  await deps.log.save({ name: req.name.trim(), topic: req.topic, message: req.message.trim() });
  return { zalo: contact.zalo, email: contact.email };
}
