import type { AdminHealthSummaryDto, ArticleStatus, LinkCheckDto, Topic } from "@shared/contracts";
import { extractHttpUrlsFromHtml, isSafeExternalUrl, monthsSince } from "../domain/linkAudit";
import type { HealthRepository, LinkCheckRecord, LinkTarget } from "../application/ports";

interface LinkRow {
  id: number;
  source_type: "ref" | "article";
  source_id: string;
  source_title: string;
  url: string;
  status_code: number | null;
  ok: number;
  error: string;
  checked_at: string;
}

interface StaleRow {
  slug: string;
  title: string;
  topic: Topic;
  status: ArticleStatus;
  updated_at: string;
}

const mapLink = (r: LinkRow): LinkCheckDto => ({
  id: r.id,
  sourceType: r.source_type,
  sourceId: r.source_id,
  sourceTitle: r.source_title,
  url: r.url,
  statusCode: r.status_code,
  ok: !!r.ok,
  error: r.error,
  checkedAt: r.checked_at,
});

export class D1HealthRepository implements HealthRepository {
  constructor(private readonly db: D1Database) {}

  async listLinkTargets(): Promise<LinkTarget[]> {
    const [refsRes, artsRes] = await Promise.all([
      this.db
        .prepare("SELECT id, title, url FROM refs WHERE url IS NOT NULL AND TRIM(url) != ''")
        .all<{ id: number; title: string; url: string }>(),
      this.db
        .prepare("SELECT slug, title, content_html FROM articles")
        .all<{ slug: string; title: string; content_html: string }>(),
    ]);

    const targets: LinkTarget[] = [];
    for (const r of refsRes.results) {
      const clean = r.url.trim();
      if (isSafeExternalUrl(clean)) {
        targets.push({ sourceType: "ref", sourceId: String(r.id), sourceTitle: r.title, url: clean });
      }
    }
    for (const a of artsRes.results) {
      for (const url of extractHttpUrlsFromHtml(a.content_html)) {
        targets.push({ sourceType: "article", sourceId: a.slug, sourceTitle: a.title, url });
      }
    }
    return targets;
  }

  async saveLinkChecks(records: LinkCheckRecord[], activeTargets: LinkTarget[]): Promise<void> {
    const stmts: D1PreparedStatement[] = [];
    for (const r of records) {
      stmts.push(
        this.db
          .prepare(
            `INSERT INTO link_checks (source_type, source_id, source_title, url, status_code, ok, error, checked_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, CURRENT_TIMESTAMP)
             ON CONFLICT(source_type, source_id, url) DO UPDATE SET
               source_title = excluded.source_title,
               status_code = excluded.status_code,
               ok = excluded.ok,
               error = excluded.error,
               checked_at = CURRENT_TIMESTAMP`,
          )
          .bind(r.sourceType, r.sourceId, r.sourceTitle, r.url, r.statusCode, r.ok ? 1 : 0, r.error),
      );
    }
    if (stmts.length > 0) await this.db.batch(stmts);

    // Dọn các bản ghi link_checks cũ không còn tồn tại trong refs hoặc bài viết
    const existing = await this.db
      .prepare("SELECT id, source_type, source_id, url FROM link_checks")
      .all<{ id: number; source_type: string; source_id: string; url: string }>();
    const activeKeys = new Set(activeTargets.map((t) => `${t.sourceType}|${t.sourceId}|${t.url}`));
    const staleIds = existing.results
      .filter((row) => !activeKeys.has(`${row.source_type}|${row.source_id}|${row.url}`))
      .map((row) => row.id);
    if (staleIds.length > 0) {
      await this.db.batch(
        staleIds.map((id) => this.db.prepare("DELETE FROM link_checks WHERE id = ?1").bind(id)),
      );
    }
  }

  async markStaleArticles(cutoffSqlite: string): Promise<number> {
    await this.db.batch([
      this.db
        .prepare("UPDATE articles SET needs_review = 1 WHERE datetime(updated_at) <= datetime(?1)")
        .bind(cutoffSqlite),
      this.db
        .prepare("UPDATE articles SET needs_review = 0 WHERE datetime(updated_at) > datetime(?1)")
        .bind(cutoffSqlite),
    ]);
    const row = await this.db
      .prepare("SELECT COUNT(*) AS n FROM articles WHERE needs_review = 1")
      .first<{ n: number }>();
    return Number(row?.n ?? 0);
  }

  async getSummary(cutoffSqlite: string, now = new Date()): Promise<AdminHealthSummaryDto> {
    const [brokenRes, statsRow, staleRes] = await Promise.all([
      this.db
        .prepare("SELECT * FROM link_checks WHERE ok = 0 ORDER BY checked_at DESC, id DESC LIMIT 100")
        .all<LinkRow>(),
      this.db
        .prepare("SELECT COUNT(*) AS total, MAX(checked_at) AS last_checked FROM link_checks")
        .first<{ total: number; last_checked: string | null }>(),
      this.db
        .prepare(
          `SELECT slug, title, topic, status, updated_at FROM articles
           WHERE needs_review = 1 OR datetime(updated_at) <= datetime(?1)
           ORDER BY updated_at ASC`,
        )
        .bind(cutoffSqlite)
        .all<StaleRow>(),
    ]);

    return {
      brokenLinks: brokenRes.results.map(mapLink),
      totalLinksChecked: Number(statsRow?.total ?? 0),
      lastCheckedAt: statsRow?.last_checked ?? null,
      staleArticles: staleRes.results.map((r) => ({
        slug: r.slug,
        title: r.title,
        topic: r.topic,
        status: r.status,
        updatedAt: r.updated_at,
        monthsOld: monthsSince(r.updated_at, now),
      })),
    };
  }
}
