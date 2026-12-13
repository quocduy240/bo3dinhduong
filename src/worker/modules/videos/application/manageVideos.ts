import type { AdminVideoDto, AdminVideoPatch } from "@shared/contracts";
import { AppError } from "../../../core/errors";
import type { VideoRecord, VideoRepository } from "./ports";

export function toAdminVideoDto(v: VideoRecord): AdminVideoDto {
  return {
    youtubeId: v.youtubeId,
    title: v.title,
    description: v.description,
    topic: v.topic,
    isBo3: v.isBo3,
    nearProductAllowed: v.nearProductAllowed,
    startSeconds: v.startSeconds,
    status: v.status,
    pinned: v.pinned,
    publishedAt: v.publishedAt,
  };
}

export async function listAllVideosForAdmin(repo: VideoRepository): Promise<AdminVideoDto[]> {
  const items = await repo.listAll();
  return items.map(toAdminVideoDto);
}

/** Cập nhật thuộc tính quản trị của một video; báo lỗi nếu thiếu dữ liệu hoặc không tồn tại. */
export async function updateVideoForAdmin(
  repo: VideoRepository,
  youtubeId: string,
  patch: AdminVideoPatch,
): Promise<AdminVideoDto> {
  if (Object.keys(patch).length === 0) {
    throw new AppError("VALIDATION", "Cần ít nhất một trường để cập nhật video");
  }
  const updated = await repo.updateByYoutubeId(youtubeId, patch);
  if (!updated) throw new AppError("NOT_FOUND", "Không tìm thấy video");
  return toAdminVideoDto(updated);
}
