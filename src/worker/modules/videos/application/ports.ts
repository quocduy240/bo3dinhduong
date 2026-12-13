import type { Topic, VideoDto } from "@shared/contracts";

export interface VideoRecord {
  youtubeId: string; title: string; description: string; publishedAt: string | null;
  topic: Topic; isBo3: boolean; nearProductAllowed: boolean; startSeconds: number;
  status: "published" | "pending" | "hidden"; pinned: boolean;
}

export interface VideoQuery {
  byTopic(topic: Topic, limit: number, opts: { nearProduct: boolean }): Promise<VideoDto[]>;
  latest(limit: number): Promise<VideoDto[]>;
}

export interface VideoRepository extends VideoQuery {
  /** Thêm mới hoặc cập nhật tiêu đề/mô tả; không ghi đè chủ đề, trạng thái, ghim do quản trị chỉnh tay. */
  upsertFromFeed(v: VideoRecord): Promise<"inserted" | "updated">;
}

export interface FeedEntry { youtubeId: string; title: string; description: string; publishedAt: string }

export interface ChannelFeed { fetchLatest(channelId: string): Promise<FeedEntry[]> }
