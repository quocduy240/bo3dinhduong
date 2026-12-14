// src/worker/modules/contact/infrastructure/adapters.ts
import type { ContactRequestDto, ContactTopic } from "@shared/duyvo";
import type { ChallengeStore, ContactLog, StoredChallenge } from "../application/ports";

export class KvChallengeStore implements ChallengeStore {
  constructor(private readonly kv: KVNamespace) {}
  async put(id: string, value: StoredChallenge, ttlSeconds: number): Promise<void> {
    await this.kv.put(`contact:ch:${id}`, JSON.stringify(value), { expirationTtl: Math.max(60, ttlSeconds) });
  }
  async take(id: string): Promise<StoredChallenge | null> {
    if (!/^[a-f0-9-]{36}$/.test(id)) return null;
    const key = `contact:ch:${id}`;
    const v = await this.kv.get<StoredChallenge>(key, "json");
    if (v) await this.kv.delete(key);
    return v;
  }
}

export class D1ContactLog implements ContactLog {
  constructor(private readonly db: D1Database) {}
  async save(e: { name: string; topic: ContactTopic; message: string }): Promise<void> {
    await this.db.prepare("INSERT INTO contact_requests (name, topic, message) VALUES (?, ?, ?)").bind(e.name, e.topic, e.message).run();
  }
  async list(limit: number): Promise<ContactRequestDto[]> {
    const r = await this.db.prepare("SELECT id, name, topic, message, created_at AS createdAt FROM contact_requests ORDER BY id DESC LIMIT ?")
      .bind(limit).all<ContactRequestDto>();
    return r.results;
  }
  async remove(id: number): Promise<void> {
    await this.db.prepare("DELETE FROM contact_requests WHERE id = ?").bind(id).run();
  }
}
