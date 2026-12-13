import { isSafeExternalUrl, staleCutoffSqlite } from "../domain/linkAudit";
import type { HeadCheckResult, HealthRepository, LinkCheckRecord, LinkProber } from "./ports";

export interface HealthRunSummary {
  checkedUrls: number;
  brokenCount: number;
  staleArticlesCount: number;
  checkedAt: string;
}

/**
 * Use case định kỳ ngày 1 hằng tháng (hoặc chạy tay từ /admin):
 * 1. HEAD toàn bộ URL hợp lệ trong refs và contentHtml (gộp URL trùng, giới hạn subrequest an toàn).
 * 2. Lưu kết quả vào bảng link_checks.
 * 3. Đánh dấu bài có updated_at quá 12 tháng (needs_review = 1).
 */
export async function runMonthlyHealthCheck(
  repo: HealthRepository,
  prober: LinkProber,
  opts: { now?: Date; maxUniqueUrls?: number; concurrency?: number } = {},
): Promise<HealthRunSummary> {
  const now = opts.now ?? new Date();
  const maxUnique = opts.maxUniqueUrls ?? 45;
  const concurrency = Math.max(1, Math.min(opts.concurrency ?? 6, 10));
  const cutoff = staleCutoffSqlite(now);

  const allTargets = (await repo.listLinkTargets()).filter((t) => isSafeExternalUrl(t.url));
  const uniqueUrls = [...new Set(allTargets.map((t) => t.url))].slice(0, maxUnique);
  const resultsByUrl = new Map<string, HeadCheckResult>();

  for (let i = 0; i < uniqueUrls.length; i += concurrency) {
    const batch = uniqueUrls.slice(i, i + concurrency);
    const settled = await Promise.all(
      batch.map(async (url) => [url, await prober.head(url)] as const),
    );
    for (const [url, res] of settled) resultsByUrl.set(url, res);
  }

  const records: LinkCheckRecord[] = [];
  for (const t of allTargets) {
    const res = resultsByUrl.get(t.url);
    if (res) records.push({ ...t, ...res });
  }

  await repo.saveLinkChecks(records, allTargets);
  const staleArticlesCount = await repo.markStaleArticles(cutoff);
  const brokenUrls = [...resultsByUrl.values()].filter((r) => !r.ok).length;

  return {
    checkedUrls: uniqueUrls.length,
    brokenCount: brokenUrls,
    staleArticlesCount,
    checkedAt: now.toISOString(),
  };
}
