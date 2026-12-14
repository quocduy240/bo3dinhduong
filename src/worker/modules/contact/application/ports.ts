// src/worker/modules/contact/application/ports.ts
import type { ContactRequestDto, ContactTopic } from "@shared/duyvo";

export interface StoredChallenge { answer: string; issuedAt: number }

export interface ChallengeStore {
  put(id: string, value: StoredChallenge, ttlSeconds: number): Promise<void>;
  /** Lấy và xoá ngay: mỗi câu hỏi chỉ dùng một lần. */
  take(id: string): Promise<StoredChallenge | null>;
}

export interface ContactLog {
  save(entry: { name: string; topic: ContactTopic; message: string }): Promise<void>;
  list(limit: number): Promise<ContactRequestDto[]>;
  remove(id: number): Promise<void>;
}
