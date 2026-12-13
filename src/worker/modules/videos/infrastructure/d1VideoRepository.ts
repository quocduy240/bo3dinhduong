import type { Topic, VideoDto } from "@shared/contracts";
import type { VideoRecord, VideoRepository } from "../application/ports";

interface Row { youtube_id: string; title: string; topic: Topic; start_seconds: number; published_at: string | null }
const dto = (r: Row): VideoDto => ({
  youtubeId: r.youtube_id, title: r.title, topic: r.topic, startSeconds: r.start_seconds, publishedAt: r.published_at,
});

export class D1VideoRepository implements VideoRepository {
  constructor(private readonly db: D1Database) {}

  async byTopic(topic: Topic, limit: number, { nearProduct }: { nearProduct: boolean }) {
    const { results } = await this.db
      .prepare(`SELECT youtube_id,title,topic,start_seconds,published_at FROM videos
                WHERE status='published' AND (topic = ?1 OR topic = 'bo3') ${nearProduct ? "AND near_product_allowed = 1" : ""}
                ORDER BY pinned DESC, published_at DESC LIMIT ?2`)
      .bind(topic, limit).all<Row>();
    return results.map(dto);
  }

  async latest(limit: number) {
    const { results } = await this.db
      .prepare(`SELECT youtube_id,title,topic,start_seconds,published_at FROM videos
                WHERE status='published' AND is_bo3 = 1 ORDER BY pinned DESC, published_at DESC LIMIT ?1`)
      .bind(limit).all<Row>();
    return results.map(dto);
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
