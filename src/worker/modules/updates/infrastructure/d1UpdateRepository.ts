import type { EvidenceLevel, Topic } from "@shared/contracts";
import { normalizeVi } from "@shared/text";
import type {
  ArticleOption,
  AuditLogEntry,
  DraftPatch,
  QueueFilter,
  QueueItem,
  QueueStats,
  UpdateRepository,
} from "../application/ports";

interface Row {
  id: number;
  source: "pubmed" | "manual";
  external_id: string;
  topic: Topic;
  kind: string;
  level: EvidenceLevel;
  title: string;
  authors: string;
  venue: string;
  year: number;
  url: string;
  summary_vi: string;
  related_article_slug: string | null;
  update_paragraph_vi: string;
  status: QueueItem["status"];
  flags: string;
  created_at: string;
  decided_at: string | null;
}

const map = (r: Row): QueueItem => ({
  id: r.id,
  source: r.source === "manual" ? "manual" : "pubmed",
  externalId: r.external_id,
  topic: r.topic,
  kind: r.kind,
  level: r.level,
  title: r.title,
  authors: r.authors,
  venue: r.venue,
  year: r.year,
  url: r.url,
  summaryVi: r.summary_vi,
  relatedArticleSlug: r.related_article_slug,
  updateParagraphVi: r.update_paragraph_vi,
  status: r.status,
  flags: JSON.parse(r.flags || "[]") as string[],
  createdAt: r.created_at,
  decidedAt: r.decided_at ?? null,
});

export class D1UpdateRepository implements UpdateRepository {
  constructor(private readonly db: D1Database) {}

  async knownIds(ids: string[]) {
    if (!ids.length) return new Set<string>();
    const ph = ids.map((_, i) => `?${i + 1}`).join(",");
    const { results } = await this.db
      .prepare(`SELECT external_id FROM update_queue WHERE external_id IN (${ph})`)
      .bind(...ids)
      .all<{ external_id: string }>();
    return new Set(results.map((r) => r.external_id));
  }

  async enqueue(i: Omit<QueueItem, "id" | "status" | "createdAt" | "decidedAt">) {
    await this.db
      .prepare(
        `INSERT OR IGNORE INTO update_queue (source,external_id,topic,kind,level,title,authors,venue,year,url,summary_vi,
        related_article_slug,update_paragraph_vi,flags) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)`,
      )
      .bind(
        i.source,
        i.externalId,
        i.topic,
        i.kind,
        i.level,
        i.title,
        i.authors,
        i.venue,
        i.year,
        i.url,
        i.summaryVi,
        i.relatedArticleSlug,
        i.updateParagraphVi,
        JSON.stringify(i.flags),
      )
      .run();
  }

  async enqueueReturning(i: Omit<QueueItem, "id" | "status" | "createdAt" | "decidedAt">) {
    const res = await this.db
      .prepare(
        `INSERT OR IGNORE INTO update_queue (source,external_id,topic,kind,level,title,authors,venue,year,url,summary_vi,
        related_article_slug,update_paragraph_vi,flags) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)`,
      )
      .bind(
        i.source,
        i.externalId,
        i.topic,
        i.kind,
        i.level,
        i.title,
        i.authors,
        i.venue,
        i.year,
        i.url,
        i.summaryVi,
        i.relatedArticleSlug,
        i.updateParagraphVi,
        JSON.stringify(i.flags),
      )
      .run();
    const row = await this.db
      .prepare("SELECT * FROM update_queue WHERE source=?1 AND external_id=?2 LIMIT 1")
      .bind(i.source, i.externalId)
      .first<Row>();
    const inserted = (res.meta?.changes ?? 0) > 0;
    return { inserted, item: row ? map(row) : null };
  }

  async pending() {
    const { results } = await this.db
      .prepare("SELECT * FROM update_queue WHERE status='pending' ORDER BY created_at DESC LIMIT 50")
      .all<Row>();
    return results.map(map);
  }

  async list(filter: QueueFilter = {}) {
    const clauses: string[] = [];
    const params: unknown[] = [];
    const status = filter.status ?? "pending";
    if (status !== "all") {
      params.push(status);
      clauses.push(`status=?${params.length}`);
    }
    if (filter.topic && filter.topic !== "all") {
      params.push(filter.topic);
      clauses.push(`topic=?${params.length}`);
    }
    if (filter.level && filter.level !== "all") {
      params.push(filter.level);
      clauses.push(`level=?${params.length}`);
    }
    if (filter.flaggedOnly) {
      clauses.push(`flags != '[]' AND flags != ''`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const order = status === "pending" ? "created_at DESC, id DESC" : "COALESCE(decided_at, created_at) DESC, id DESC";
    const limit = Math.min(Math.max(filter.limit ?? 80, 1), 150);
    params.push(limit);

    const { results } = await this.db
      .prepare(`SELECT * FROM update_queue ${where} ORDER BY ${order} LIMIT ?${params.length}`)
      .bind(...params)
      .all<Row>();

    const items = results.map(map);
    const q = normalizeVi((filter.q ?? "").trim());
    if (!q) return items;
    return items.filter((it) =>
      normalizeVi(`${it.title} ${it.authors} ${it.venue} ${it.summaryVi} ${it.externalId} ${it.relatedArticleSlug ?? ""}`).includes(q),
    );
  }

  async stats(): Promise<QueueStats> {
    const [statusRows, flaggedRow, topicRows, refsRow, updatesRow] = await Promise.all([
      this.db.prepare("SELECT status, COUNT(*) AS n FROM update_queue GROUP BY status").all<{ status: string; n: number }>(),
      this.db.prepare("SELECT COUNT(*) AS n FROM update_queue WHERE status='pending' AND flags != '[]' AND flags != ''").first<{ n: number }>(),
      this.db.prepare("SELECT topic, COUNT(*) AS n FROM update_queue WHERE status='pending' GROUP BY topic").all<{ topic: string; n: number }>(),
      this.db.prepare("SELECT COUNT(*) AS n FROM refs").first<{ n: number }>(),
      this.db.prepare("SELECT COUNT(*) AS n FROM article_updates").first<{ n: number }>(),
    ]);

    const counts: Record<string, number> = {};
    for (const r of statusRows.results) counts[r.status] = Number(r.n ?? 0);
    const byTopicPending: Record<string, number> = {};
    for (const r of topicRows.results) byTopicPending[r.topic] = Number(r.n ?? 0);

    return {
      pending: counts.pending ?? 0,
      approved: counts.approved ?? 0,
      rejected: counts.rejected ?? 0,
      flaggedPending: Number(flaggedRow?.n ?? 0),
      totalRefs: Number(refsRow?.n ?? 0),
      articleUpdatesCount: Number(updatesRow?.n ?? 0),
      byTopicPending,
    };
  }

  async get(id: number) {
    const r = await this.db.prepare("SELECT * FROM update_queue WHERE id=?1").bind(id).first<Row>();
    return r ? map(r) : null;
  }

  async updateDraft(id: number, patch: DraftPatch) {
    const existing = await this.get(id);
    if (!existing || existing.status !== "pending") return null;
    const topic = patch.topic ?? existing.topic;
    const level = patch.level ?? existing.level;
    const kind = patch.kind ?? existing.kind;
    await this.db
      .prepare(
        `UPDATE update_queue
         SET summary_vi=?2, update_paragraph_vi=?3, related_article_slug=?4, topic=?5, level=?6, kind=?7, flags=?8
         WHERE id=?1 AND status='pending'`,
      )
      .bind(
        id,
        patch.summaryVi,
        patch.updateParagraphVi,
        patch.relatedArticleSlug,
        topic,
        level,
        kind,
        JSON.stringify(patch.flags),
      )
      .run();
    return this.get(id);
  }

  async approve(i: QueueItem, actor: string) {
    const stmts = [
      this.db
        .prepare(
          `UPDATE update_queue
           SET status='approved', summary_vi=?2, update_paragraph_vi=?3, related_article_slug=?4, topic=?5, level=?6, kind=?7, flags='[]', decided_at=CURRENT_TIMESTAMP
           WHERE id=?1`,
        )
        .bind(i.id, i.summaryVi, i.updateParagraphVi, i.relatedArticleSlug, i.topic, i.level, i.kind),
      this.db
        .prepare("INSERT INTO refs (topic,kind,level,year,authors,title,venue,summary_vi,url) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
        .bind(i.topic, i.kind, i.level, i.year, i.authors, i.title, i.venue, i.summaryVi, i.url),
      this.db
        .prepare("INSERT INTO audit_log (actor,action,target,detail) VALUES (?1,'approve',?2,?3)")
        .bind(actor, `queue:${i.id}`, `${i.title.slice(0, 140)} · ${i.url}`),
    ];
    if (i.relatedArticleSlug) {
      stmts.push(
        this.db
          .prepare("INSERT INTO article_updates (article_slug,paragraph_vi,source_url,level) VALUES (?1,?2,?3,?4)")
          .bind(i.relatedArticleSlug, i.updateParagraphVi, i.url, i.level),
        this.db.prepare("UPDATE articles SET updated_at=CURRENT_TIMESTAMP WHERE slug=?1").bind(i.relatedArticleSlug),
      );
    }
    await this.db.batch(stmts);
  }

  async reject(id: number, actor: string, reason: string) {
    await this.db.batch([
      this.db.prepare("UPDATE update_queue SET status='rejected', decided_at=CURRENT_TIMESTAMP WHERE id=?1").bind(id),
      this.db
        .prepare("INSERT INTO audit_log (actor,action,target,detail) VALUES (?1,'reject',?2,?3)")
        .bind(actor, `queue:${id}`, reason || "Bỏ khỏi hàng chờ"),
    ]);
  }

  async restore(id: number, actor: string) {
    await this.db.batch([
      this.db.prepare("UPDATE update_queue SET status='pending', decided_at=NULL WHERE id=?1 AND status='rejected'").bind(id),
      this.db
        .prepare("INSERT INTO audit_log (actor,action,target,detail) VALUES (?1,'restore',?2,?3)")
        .bind(actor, `queue:${id}`, "Khôi phục về hàng chờ duyệt"),
    ]);
  }

  async articleSlugs() {
    const { results } = await this.db
      .prepare("SELECT slug FROM articles WHERE status='published'")
      .all<{ slug: string }>();
    return results.map((r) => r.slug);
  }

  async articleOptions(): Promise<ArticleOption[]> {
    const { results } = await this.db
      .prepare("SELECT slug, title, topic FROM articles WHERE status='published' ORDER BY is_pillar DESC, updated_at DESC")
      .all<ArticleOption>();
    return results;
  }

  async auditHistory(limit = 30): Promise<AuditLogEntry[]> {
    const n = Math.min(Math.max(limit, 1), 100);
    const { results } = await this.db
      .prepare("SELECT id, actor, action, target, detail, at FROM audit_log ORDER BY at DESC, id DESC LIMIT ?1")
      .bind(n)
      .all<AuditLogEntry>();
    return results;
  }
}
