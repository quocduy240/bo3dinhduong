// tests/unit/duyvo.test.ts
import { describe, expect, it } from "vitest";
import type { DuyVoSettings, ContactRevealRequest } from "../../src/shared/duyvo";
import { DEFAULT_SETTINGS, toPublic, withDefaults } from "../../src/worker/modules/settings/domain/settings";
import { ContactDisabledError, ContactVerificationError, makeChallenge, verifyContactRequest } from "../../src/worker/modules/contact/domain/verification";
import { issueChallenge, revealContact, type ContactDeps } from "../../src/worker/modules/contact/application/useCases";
import type { SettingsRepository } from "../../src/worker/modules/settings/application/ports";
import type { ChallengeStore, ContactLog, StoredChallenge } from "../../src/worker/modules/contact/application/ports";

const full: DuyVoSettings = {
  watermark: { enabled: true, text: "Duy Vo", burnInUploads: true },
  sponsor: { enabled: true, bankName: "Vietcombank", bankBin: "970436", accountName: "VO QUOC DUY", accountNumber: "0071000629172", transferNote: "Tai tro", paypalEmail: "a@b.com", message: "m" },
  contact: { enabled: true, zalo: "0946778933", email: "duy@example.com", intro: "xin chào" },
  videos: { enabled: true, heading: "h", intro: "i", channelBlurb: "", items: [] },
  updatedAt: "2026-12-14T00:00:00.000Z",
};

describe("cài đặt Duy Vo", () => {
  it("bản công khai không bao giờ chứa Zalo hay email", () => {
    const json = JSON.stringify(toPublic(full));
    expect(json).not.toContain("0946778933");
    expect(json).not.toContain("duy@example.com");
    expect(toPublic(full).contact.enabled).toBe(true);
  });
  it("tắt tài trợ thì không trả số tài khoản", () => {
    expect(toPublic({ ...full, sponsor: { ...full.sponsor, enabled: false } }).sponsor.accountNumber).toBe("");
  });
  it("bật giao lưu nhưng chưa có liên hệ thì coi như tắt", () => {
    expect(toPublic({ ...full, contact: { ...full.contact, zalo: "", email: "" } }).contact.enabled).toBe(false);
  });
  it("gộp mặc định khi bản lưu thiếu trường", () => {
    expect(withDefaults(null)).toEqual(DEFAULT_SETTINGS);
    expect(withDefaults({ watermark: { enabled: true } } as never).watermark.text).toBe("Duy Vo");
  });
});

const good = (over: Partial<ContactRevealRequest> = {}): ContactRevealRequest => ({
  challengeId: "x", answer: "9", name: "Lan", topic: "an-uong", consent: true, website: "",
  message: "Tôi muốn hỏi cách sắp xếp bữa sáng thực dưỡng cho gia đình 4 người, con nhỏ 6 tuổi.", ...over,
});
const ch = { answer: "9", issuedAt: 0 };

describe("xác thực người thật có nhu cầu", () => {
  it("câu hỏi viết bằng chữ, đáp án là tổng", () => {
    const c = makeChallenge(() => 0.5);
    expect(c.question).toMatch(/^Năm cộng năm/);
    expect(c.answer).toBe("10");
  });
  it("hợp lệ thì không báo lỗi", () => {
    expect(() => verifyContactRequest(good(), ch, 20_000)).not.toThrow();
  });
  it.each([
    ["ô bẫy có chữ", good({ website: "http://spam" }), 20_000],
    ["điền quá nhanh", good(), 3_000],
    ["hết hạn", good(), 31 * 60_000],
    ["sai đáp án", good({ answer: "8" }), 20_000],
    ["nhu cầu quá ngắn", good({ message: "cho xin số zalo" }), 20_000],
    ["nhiều đường dẫn", good({ message: "xem http://a.com và http://b.com rồi trả lời giúp tôi với nhé" }), 20_000],
    ["chưa đồng ý", good({ consent: false }), 20_000],
  ])("chặn khi %s", (_, req, now) => {
    expect(() => verifyContactRequest(req, ch, now)).toThrow(ContactVerificationError);
  });
});

class MemSettings implements SettingsRepository {
  constructor(public value: DuyVoSettings | null) {}
  async load() { return this.value; }
  async save(s: DuyVoSettings) { this.value = s; }
}
class MemChallenges implements ChallengeStore {
  m = new Map<string, StoredChallenge>();
  async put(id: string, v: StoredChallenge) { this.m.set(id, v); }
  async take(id: string) { const v = this.m.get(id) ?? null; this.m.delete(id); return v; }
}
class MemLog implements ContactLog {
  saved: { name: string }[] = [];
  async save(e: { name: string }) { this.saved.push(e); }
  async list() { return []; }
  async remove() {}
}

describe("use case giao lưu", () => {
  const make = (settings: DuyVoSettings | null, clock: { t: number }) => {
    const challenges = new MemChallenges(); const log = new MemLog();
    const deps: ContactDeps = { settings: new MemSettings(settings), challenges, log, newId: () => "id-1", rand: () => 0, now: () => clock.t };
    return { deps, challenges, log };
  };

  it("qua xác thực mới trả liên hệ, lưu yêu cầu, câu hỏi chỉ dùng một lần", async () => {
    const clock = { t: 1_000 };
    const { deps, log } = make(full, clock);
    const c = await issueChallenge(deps);
    expect(c.question).toMatch(/^Một cộng một/);
    clock.t = 15_000;
    const r = await revealContact(deps, good({ challengeId: c.id, answer: "2" }));
    expect(r).toEqual({ zalo: "0946778933", email: "duy@example.com" });
    expect(log.saved).toHaveLength(1);
    await expect(revealContact(deps, good({ challengeId: c.id, answer: "2" }))).rejects.toThrow(ContactVerificationError);
  });
  it("sai xác thực thì không lưu và không trả liên hệ", async () => {
    const clock = { t: 1_000 };
    const { deps, log } = make(full, clock);
    const c = await issueChallenge(deps);
    clock.t = 15_000;
    await expect(revealContact(deps, good({ challengeId: c.id, answer: "7" }))).rejects.toThrow(ContactVerificationError);
    expect(log.saved).toHaveLength(0);
  });
  it("tắt giao lưu thì báo lỗi miền riêng", async () => {
    const { deps } = make({ ...full, contact: { ...full.contact, enabled: false } }, { t: 0 });
    await expect(issueChallenge(deps)).rejects.toThrow(ContactDisabledError);
  });
});
