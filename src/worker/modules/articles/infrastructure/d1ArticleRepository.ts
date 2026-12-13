import type { ArticleUpdateDto, Topic } from "@shared/contracts";
import type { Article } from "../domain/article";
import type { ArticleRepository } from "../application/ports";

interface Row {
  id: number; slug: string; title: string; excerpt: string; topic: Topic; is_pillar: number;
  content_html: string; cover_url: string | null; health_sensitive: number; status: Article["status"];
  needs_review?: number; updated_at: string;
}

const map = (r: Row): Article => ({
  id: r.id, slug: r.slug, title: r.title, excerpt: r.excerpt, topic: r.topic, isPillar: !!r.is_pillar,
  contentHtml: r.content_html, coverUrl: r.cover_url, healthSensitive: !!r.health_sensitive, status: r.status,
  needsReview: !!r.needs_review, updatedAt: r.updated_at,
});

/** Phân trang theo con trỏ (keyset) thay vì OFFSET: ổn định và nhanh khi có hàng trăm bài. */
export class D1ArticleRepository implements ArticleRepository {
  constructor(private readonly db: D1Database) {}

  async list({ topic, limit, cursor }: { topic?: Topic; limit: number; cursor?: string }) {
    const after = cursor ? Number(atob(cursor)) : Number.MAX_SAFE_INTEGER;
    const sql = `SELECT * FROM articles WHERE status='published' AND id < ?1 ${topic ? "AND topic = ?3" : ""}
                 ORDER BY id DESC LIMIT ?2`;
    const stmt = topic ? this.db.prepare(sql).bind(after, limit + 1, topic) : this.db.prepare(sql).bind(after, limit + 1);
    const { results } = await stmt.all<Row>();
    const rows = results.slice(0, limit);
    const last = rows.at(-1);
    return { items: rows.map(map), nextCursor: results.length > limit && last ? btoa(String(last.id)) : null };
  }

  async listAll() {
    const { results } = await this.db
      .prepare("SELECT * FROM articles ORDER BY updated_at DESC, id DESC")
      .all<Row>();
    return results.map(map);
  }

  async findBySlug(slug: string) {
    const r = await this.db.prepare("SELECT * FROM articles WHERE slug = ?1").bind(slug).first<Row>();
    return r ? map(r) : null;
  }

  async related(a: Article, limit: number) {
    const { results } = await this.db
      .prepare(`SELECT * FROM articles WHERE status='published' AND id != ?1
                ORDER BY (topic = ?2) DESC, is_pillar DESC, updated_at DESC LIMIT ?3`)
      .bind(a.id, a.topic, limit)
      .all<Row>();
    return results.map(map);
  }

  async updatesFor(slug: string) {
    const { results } = await this.db
      .prepare("SELECT paragraph_vi, source_url, level, created_at FROM article_updates WHERE article_slug=?1 ORDER BY created_at DESC LIMIT 5")
      .bind(slug).all<{ paragraph_vi: string; source_url: string; level: ArticleUpdateDto["level"]; created_at: string }>();
    return results.map((r) => ({ paragraphVi: r.paragraph_vi, sourceUrl: r.source_url, level: r.level, createdAt: r.created_at }));
  }

  async upsert(i: Omit<Article, "id" | "updatedAt">) {
    const r = await this.db
      .prepare(`INSERT INTO articles (slug,title,excerpt,topic,is_pillar,content_html,cover_url,health_sensitive,status,needs_review,updated_at)
                VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,0,CURRENT_TIMESTAMP)
                ON CONFLICT(slug) DO UPDATE SET title=excluded.title, excerpt=excluded.excerpt, topic=excluded.topic,
                  is_pillar=excluded.is_pillar, content_html=excluded.content_html, cover_url=excluded.cover_url,
                  health_sensitive=excluded.health_sensitive, status=excluded.status, needs_review=0, updated_at=CURRENT_TIMESTAMP
                RETURNING *`)
      .bind(i.slug, i.title, i.excerpt, i.topic, i.isPillar ? 1 : 0, i.contentHtml, i.coverUrl, i.healthSensitive ? 1 : 0, i.status)
      .first<Row>();
    return map(r!);
  }
}
