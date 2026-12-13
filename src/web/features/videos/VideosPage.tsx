import type { VideoDto } from "@shared/contracts";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";
import { LiteYouTube } from "../../shared/ui/LiteYouTube";
import { YT_CHANNEL } from "../../shared/ui/config";

export function VideosPage() {
  useSeo("Video Duy Vo về bộ 3", "Video dùng sản phẩm thật, cách pha, cách dùng tảo, cỏ lúa mì non và siêu thực phẩm.");
  const { data } = useApi<VideoDto[]>("/videos/latest?limit=24");
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep">Video Duy Vo dùng sản phẩm thật</h1>
      <p className="mt-2 text-soft">Tự cập nhật khi kênh có video mới. <a className="font-bold text-leaf" href={YT_CHANNEL} target="_blank" rel="noopener">Theo dõi kênh</a></p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data?.map((v) => <LiteYouTube key={v.youtubeId} id={v.youtubeId} title={v.title} start={v.startSeconds} />)}</div>
    </main>
  );
}
