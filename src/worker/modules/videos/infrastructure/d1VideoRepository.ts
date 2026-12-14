import type { AdminVideoPatch, Topic, VideoDto, VideoStatus } from "@shared/contracts";
import type { VideoRecord, VideoRepository } from "../application/ports";

interface Row { youtube_id: string; title: string; description?: string | null; topic: Topic; start_seconds: number; published_at: string | null }
interface FullRow extends Row {
  description: string;
  is_bo3: number;
  near_product_allowed: number;
  status: VideoStatus;
  pinned: number;
}

const dto = (r: Row): VideoDto => ({
  youtubeId: r.youtube_id,
  title: r.title,
  description: r.description ?? "",
  topic: r.topic,
  startSeconds: r.start_seconds,
  publishedAt: r.published_at,
});

const full = (r: FullRow): VideoRecord => ({
  youtubeId: r.youtube_id,
  title: r.title,
  description: r.description,
  publishedAt: r.published_at,
  topic: r.topic,
  isBo3: !!r.is_bo3,
  nearProductAllowed: !!r.near_product_allowed,
  startSeconds: r.start_seconds,
  status: r.status,
  pinned: !!r.pinned,
});

export class D1VideoRepository implements VideoRepository {
  constructor(private readonly db: D1Database) {}

  async byTopic(topic: Topic, limit: number, { nearProduct }: { nearProduct: boolean }) {
    const { results } = await this.db
      .prepare(`SELECT youtube_id,title,description,topic,start_seconds,published_at FROM videos
                WHERE status='published' AND (topic = ?1 OR topic = 'bo3') ${nearProduct ? "AND near_product_allowed = 1" : ""}
                ORDER BY pinned DESC, published_at DESC LIMIT ?2`)
      .bind(topic, limit).all<Row>();
    return results.map(dto);
  }

  async latest(limit: number) {
    const { results } = await this.db
      .prepare(`SELECT youtube_id,title,description,topic,start_seconds,published_at FROM videos
                WHERE status='published' AND is_bo3 = 1 ORDER BY pinned DESC, published_at DESC LIMIT ?1`)
      .bind(limit).all<Row>();
    return results.map(dto);
  }

  async listAll() {
    const { results } = await this.db
      .prepare(`SELECT youtube_id,title,description,published_at,topic,is_bo3,near_product_allowed,start_seconds,status,pinned
                FROM videos ORDER BY pinned DESC, published_at DESC, id DESC`)
      .all<FullRow>();
    return results.map(full);
  }

  async updateByYoutubeId(youtubeId: string, patch: AdminVideoPatch) {
    const sets: string[] = [];
    const params: unknown[] = [];
    const add = (col: string, val: unknown) => {
      params.push(val);
      sets.push(`${col} = ?${params.length}`);
    };
    if (patch.topic !== undefined) add("topic", patch.topic);
    if (patch.pinned !== undefined) add("pinned", patch.pinned ? 1 : 0);
    if (patch.status !== undefined) add("status", patch.status);
    if (patch.startSeconds !== undefined) add("start_seconds", patch.startSeconds);
    if (patch.isBo3 !== undefined) add("is_bo3", patch.isBo3 ? 1 : 0);
    if (patch.nearProductAllowed !== undefined) add("near_product_allowed", patch.nearProductAllowed ? 1 : 0);
    if (sets.length === 0) return null;

    params.push(youtubeId);
    const sql = `UPDATE videos SET ${sets.join(", ")}, updated_at = CURRENT_TIMESTAMP
                 WHERE youtube_id = ?${params.length}
                 RETURNING youtube_id,title,description,published_at,topic,is_bo3,near_product_allowed,start_seconds,status,pinned`;
    const row = await this.db.prepare(sql).bind(...params).first<FullRow>();
    return row ? full(row) : null;
  }

  async upsertFromFeed(v: VideoRecord) {
    const existed = await this.db.prepare("SELECT 1 FROM videos WHERE youtube_id = ?1").bind(v.youtubeId).first();
    await this.db
      .prepare(`INSERT INTO videos (youtube_id,title,description,published_at,topic,is_bo3,near_product_allowed,start_seconds,status,pinned,source)
                VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,0,'rss')
                ON CONFLICT(youtube_id) DO UPDATE SET title=excluded.title, description=excluded.description, updated_at=CURRENT_TIMESTAMP`)
      .bind(v.youtubeId, v.title, v.description, v.publishedAt, v.topic, v.isBo3 ? 1 : 0, v.nearProductAllowed ? 1 : 0, v.startSeconds, v.status)
      .run();
    return existed ? "updated" : "inserted";
  }
}
