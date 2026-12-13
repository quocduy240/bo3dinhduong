import type { QueueItem, UpdateRepository } from "../application/ports";

interface Row {
  id: number; source: "pubmed"; external_id: string; topic: QueueItem["topic"]; kind: string; level: QueueItem["level"];
  title: string; authors: string; venue: string; year: number; url: string; summary_vi: string;
  related_article_slug: string | null; update_paragraph_vi: string; status: QueueItem["status"]; flags: string; created_at: string;
}
const map = (r: Row): QueueItem => ({
  id: r.id, source: r.source, externalId: r.external_id, topic: r.topic, kind: r.kind, level: r.level, title: r.title,
  authors: r.authors, venue: r.venue, year: r.year, url: r.url, summaryVi: r.summary_vi, relatedArticleSlug: r.related_article_slug,
  updateParagraphVi: r.update_paragraph_vi, status: r.status, flags: JSON.parse(r.flags || "[]") as string[], createdAt: r.created_at,
});

export class D1UpdateRepository implements UpdateRepository {
  constructor(private readonly db: D1Database) {}

  async knownIds(ids: string[]) {
    if (!ids.length) return new Set<string>();
    const ph = ids.map((_, i) => `?${i + 1}`).join(",");
    const { results } = await this.db.prepare(`SELECT external_id FROM update_queue WHERE external_id IN (${ph})`).bind(...ids).all<{ external_id: string }>();
    return new Set(results.map((r) => r.external_id));
  }

  async enqueue(i: Omit<QueueItem, "id" | "status" | "createdAt">) {
    await this.db.prepare(`INSERT OR IGNORE INTO update_queue (source,external_id,topic,kind,level,title,authors,venue,year,url,summary_vi,
        related_article_slug,update_paragraph_vi,flags) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)`)
      .bind(i.source, i.externalId, i.topic, i.kind, i.level, i.title, i.authors, i.venue, i.year, i.url, i.summaryVi,
        i.relatedArticleSlug, i.updateParagraphVi, JSON.stringify(i.flags)).run();
  }

  async pending() {
    const { results } = await this.db.prepare("SELECT * FROM update_queue WHERE status='pending' ORDER BY created_at DESC LIMIT 50").all<Row>();
    return results.map(map);
  }

  async get(id: number) {
    const r = await this.db.prepare("SELECT * FROM update_queue WHERE id=?1").bind(id).first<Row>();
    return r ? map(r) : null;
  }

  async approve(i: QueueItem, actor: string) {
    const stmts = [
      this.db.prepare("UPDATE update_queue SET status='approved', summary_vi=?2, update_paragraph_vi=?3, related_article_slug=?4, decided_at=CURRENT_TIMESTAMP WHERE id=?1")
        .bind(i.id, i.summaryVi, i.updateParagraphVi, i.relatedArticleSlug),
      this.db.prepare("INSERT INTO refs (topic,kind,level,year,authors,title,venue,summary_vi,url) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
        .bind(i.topic, i.kind, i.level, i.year, i.authors, i.title, i.venue, i.summaryVi, i.url),
      this.db.prepare("INSERT INTO audit_log (actor,action,target,detail) VALUES (?1,'approve',?2,?3)").bind(actor, `queue:${i.id}`, i.url),
    ];
    if (i.relatedArticleSlug) {
      stmts.push(
        this.db.prepare("INSERT INTO article_updates (article_slug,paragraph_vi,source_url,level) VALUES (?1,?2,?3,?4)")
          .bind(i.relatedArticleSlug, i.updateParagraphVi, i.url, i.level),
        this.db.prepare("UPDATE articles SET updated_at=CURRENT_TIMESTAMP WHERE slug=?1").bind(i.relatedArticleSlug),
      );
    }
    await this.db.batch(stmts); // một giao dịch: hoặc tất cả, hoặc không gì cả
  }

  async reject(id: number, actor: string, reason: string) {
    await this.db.batch([
      this.db.prepare("UPDATE update_queue SET status='rejected', decided_at=CURRENT_TIMESTAMP WHERE id=?1").bind(id),
      this.db.prepare("INSERT INTO audit_log (actor,action,target,detail) VALUES (?1,'reject',?2,?3)").bind(actor, `queue:${id}`, reason),
    ]);
  }

  async articleSlugs() {
    const { results } = await this.db.prepare("SELECT slug FROM articles WHERE status='published'").all<{ slug: string }>();
    return results.map((r) => r.slug);
  }
}
