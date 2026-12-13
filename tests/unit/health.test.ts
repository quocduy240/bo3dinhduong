import { describe, expect, it, vi } from "vitest";
import {
  extractHttpUrlsFromHtml,
  isArticleStale,
  isHttpStatusOk,
  isSafeExternalUrl,
  monthsSince,
  staleCutoffSqlite,
} from "../../src/worker/modules/health/domain/linkAudit";
import { runMonthlyHealthCheck } from "../../src/worker/modules/health/application/runMonthlyCheck";
import type { HealthRepository, LinkCheckRecord, LinkProber, LinkTarget } from "../../src/worker/modules/health/application/ports";

describe("health/domain/linkAudit", () => {
  it("chỉ chấp nhận URL http/https công khai và chặn địa chỉ nội bộ (chống SSRF)", () => {
    expect(isSafeExternalUrl("https://pubmed.ncbi.nlm.nih.gov/16615668/")).toBe(true);
    expect(isSafeExternalUrl("http://example.org/study?a=1&b=2")).toBe(true);
    expect(isSafeExternalUrl("http://localhost:3000/api")).toBe(false);
    expect(isSafeExternalUrl("http://127.0.0.1/admin")).toBe(false);
    expect(isSafeExternalUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
    expect(isSafeExternalUrl("http://10.0.0.5/internal")).toBe(false);
    expect(isSafeExternalUrl("http://192.168.1.10/")).toBe(false);
    expect(isSafeExternalUrl("http://172.16.0.1/")).toBe(false);
    expect(isSafeExternalUrl("http://[::1]/")).toBe(false);
    expect(isSafeExternalUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeExternalUrl("https://user:pass@pubmed.ncbi.nlm.nih.gov/")).toBe(false);
  });

  it("trích xuất URL hợp lệ từ contentHtml, bỏ trùng và bỏ link nội bộ/tương đối", () => {
    const html = `
      <p><a href="https://pubmed.ncbi.nlm.nih.gov/?term=spirulina&amp;sort=date">PubMed</a></p>
      <p><a href="https://pubmed.ncbi.nlm.nih.gov/?term=spirulina&amp;sort=date">Trùng</a></p>
      <p><a href="/bai-viet/vi-sao-la-bo-3">Nội bộ</a> <a href="#muc-1">Neo</a> <a href="mailto:test@example.com">Mail</a></p>
      <p><a href="http://127.0.0.1/secret">Local</a></p>
    `;
    expect(extractHttpUrlsFromHtml(html)).toEqual([
      "https://pubmed.ncbi.nlm.nih.gov/?term=spirulina&sort=date",
    ]);
  });

  it("nhận diện chính xác bài viết quá 12 tháng và tính mốc SQLite cutoff", () => {
    const now = new Date("2026-12-01T02:00:00Z");
    expect(staleCutoffSqlite(now)).toBe("2025-12-01 02:00:00");
    expect(isArticleStale("2025-11-30 10:00:00", now)).toBe(true);
    expect(isArticleStale("2025-12-01 02:00:00", now)).toBe(true);
    expect(isArticleStale("2026-01-15 00:00:00", now)).toBe(false);
    expect(monthsSince("2025-10-01 00:00:00", now)).toBeGreaterThanOrEqual(14);
    expect(isHttpStatusOk(200)).toBe(true);
    expect(isHttpStatusOk(301)).toBe(true);
    expect(isHttpStatusOk(404)).toBe(false);
    expect(isHttpStatusOk(500)).toBe(false);
  });
});

describe("runMonthlyHealthCheck", () => {
  it("gộp URL trùng khi HEAD, lưu đủ kết quả cho refs & articles và đánh dấu bài quá 12 tháng", async () => {
    const targets: LinkTarget[] = [
      { sourceType: "ref", sourceId: "1", sourceTitle: "Nghiên cứu A", url: "https://pubmed.ncbi.nlm.nih.gov/1/" },
      { sourceType: "article", sourceId: "spirulina-chlorella", sourceTitle: "Cẩm nang tảo", url: "https://pubmed.ncbi.nlm.nih.gov/1/" },
      { sourceType: "article", sourceId: "co-lua-mi-non", sourceTitle: "Cỏ lúa mì", url: "https://example.org/broken-404" },
      { sourceType: "ref", sourceId: "2", sourceTitle: "SSRF bị chặn", url: "http://169.254.169.254/latest" },
    ];
    let savedRecords: LinkCheckRecord[] = [];
    let markedCutoff = "";
    const repo: HealthRepository = {
      listLinkTargets: async () => targets,
      saveLinkChecks: async (recs) => {
        savedRecords = recs;
      },
      markStaleArticles: async (cutoff) => {
        markedCutoff = cutoff;
        return 2;
      },
      getSummary: async () => ({ brokenLinks: [], totalLinksChecked: 0, lastCheckedAt: null, staleArticles: [] }),
    };
    const prober: LinkProber = {
      head: vi.fn(async (url: string) =>
        url.includes("broken")
          ? { statusCode: 404, ok: false, error: "HTTP 404" }
          : { statusCode: 200, ok: true, error: "" },
      ),
    };

    const res = await runMonthlyHealthCheck(repo, prober, { now: new Date("2026-12-01T02:00:00Z") });
    expect(prober.head).toHaveBeenCalledTimes(2);
    expect(res).toMatchObject({ checkedUrls: 2, brokenCount: 1, staleArticlesCount: 2 });
    expect(markedCutoff).toBe("2025-12-01 02:00:00");
    expect(savedRecords).toHaveLength(3);
    expect(savedRecords.filter((r) => !r.ok)).toHaveLength(1);
    expect(savedRecords.find((r) => !r.ok)?.sourceId).toBe("co-lua-mi-non");
  });
});
