import { Link } from "react-router";
import type { ArticleSummary, Paginated, VideoDto } from "@shared/contracts";
import { useApi } from "../../shared/hooks/useApi";
import { useSeo } from "../../shared/hooks/useSeo";
import { TrustStrip } from "../../shared/ui/TrustStrip";
import { ConsultButton } from "../../shared/ui/ConsultButton";
import { LiteYouTube } from "../../shared/ui/LiteYouTube";
import { ArticleCard } from "../articles/ArticleCard";

const products = [
  { slug: "spirulina-chlorella", img: "/media/img/tao-spirulina-chlorella-that.jpg", name: "Tảo Spirulina Chlorella", role: "Đạm thực vật, diệp lục", note: "720 viên · 50/50 · phá vách" },
  { slug: "co-lua-mi-non", img: "/media/img/co-lua-mi-that.jpg", name: "Cỏ lúa mì non", role: "Chất xơ lá xanh, kali", note: "454 g · nguyên lá · không gluten" },
  { slug: "organic-greens", img: "/media/img/organic-greens-that.jpg", name: "Organic Greens", role: "18 vi chất, lợi khuẩn", note: "244 g hoặc 305 g · 39 siêu thực phẩm" },
];

/** Luồng người dùng: hiểu nhanh (3 giây) → tin (bằng chứng, ảnh thật) → đi sâu (bài trụ cột) → quyết định (tư vấn). */
export function HomePage() {
  useSeo("", "Chuyên trang kiến thức về tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens. Biên soạn và cá nhân hoá bởi Duy Vo.");
  const { data: arts } = useApi<Paginated<ArticleSummary>>("/articles?limit=6");
  const { data: vids } = useApi<VideoDto[]>("/videos/latest?limit=4");
  return (
    <main>
      <section className="bg-gradient-to-b from-panel to-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[1.1fr_.9fr] md:py-16">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-leaf">Thức ăn là liều thuốc tốt nhất</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight text-deep sm:text-5xl">Bộ 3 dinh dưỡng xanh, hiểu đúng để dùng đúng</h1>
            <p className="mt-4 text-lg text-soft">Tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens: thành phần, bằng chứng khoa học, cách nhận biết hàng thật, do Duy Vo nghiên cứu và chia sẻ từ trải nghiệm dùng hằng ngày.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/bai-viet/vi-sao-la-bo-3" className="rounded-full bg-deep px-5 py-3 font-bold text-white">Vì sao là bộ 3?</Link>
              <span className="hidden md:block"><ConsultButton medium="home-hero" /></span>
            </div>
          </div>
          <img src="/media/img/bo3-thuc-te.jpg" alt="Ảnh thật bộ 3 sản phẩm Duy Vo đang dùng" width="900" height="1200" fetchPriority="high"
            className="mx-auto max-h-[460px] w-auto rounded-3xl object-cover shadow-xl" />
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-10"><TrustStrip /></div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-extrabold text-deep">Ba sản phẩm, ba vai trò bổ trợ</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {products.map((p) => (
            <Link key={p.slug} to={`/bai-viet/${p.slug}`} className="group overflow-hidden rounded-3xl border border-black/10 bg-white transition hover:-translate-y-1 hover:shadow-lg">
              <img src={p.img} alt={`Ảnh thật ${p.name}`} loading="lazy" className="aspect-[4/5] w-full object-cover" />
              <div className="p-4"><b className="block text-lg text-deep">{p.name}</b><span className="text-sm text-leaf">{p.role}</span><span className="block text-xs text-soft">{p.note}</span>
                <span className="mt-2 inline-block text-sm font-bold text-deep group-hover:text-leaf">Đọc cẩm nang →</span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6">
        <Link to="/bai-viet/huong-dan-dung-bo-3" className="flex items-center gap-4 rounded-3xl border border-leaf/30 bg-panel p-5 transition hover:shadow-md">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sun text-2xl">🥤</span>
          <span><b className="block text-lg text-deep">Hướng dẫn dùng bộ 3 mỗi ngày</b><span className="text-sm text-soft">Liều, cách pha ly xanh 350 ml, giờ uống sau bữa ăn và lịch làm quen tuần đầu.</span></span>
          <span className="ml-auto font-bold text-leaf">→</span>
        </Link>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="overflow-hidden rounded-3xl border border-black/10 bg-white md:grid md:grid-cols-2">
          <img src="/media/img/duy-vo.jpg" alt="Duy Vo trên một cung đường đi bộ trong rừng" width="720" height="481" loading="lazy" className="h-full w-full object-cover" />
          <div className="p-6">
            <h2 className="text-2xl font-extrabold text-deep">Vì sao Duy Vo chia sẻ</h2>
            <p className="mt-3">Duy Vo dùng bộ 3 thường xuyên trong lối sống năng động hằng ngày, từ công việc đến những chuyến đi bộ đường rừng. Vì tự dùng nên Duy Vo nghiên cứu kỹ thành phần, tiêu chuẩn chất lượng và cách nhận diện hàng thật, rồi tổng hợp lại để chia sẻ với quý bà con cô bác.</p>
            <p className="mt-3 text-soft">Bà con hãy tìm hiểu chi tiết, hỏi ý kiến bác sĩ khi cần, trước khi quyết định mua dùng.</p>
            <a href="https://www.youtube.com/@quocduy2401" target="_blank" rel="noopener" className="mt-4 inline-block font-bold text-leaf underline">Xem kênh YouTube Duy Vo →</a>
          </div>
        </div>
      </section>

      {vids && vids.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="text-2xl font-extrabold text-deep">Video mới từ kênh Duy Vo</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">{vids.map((v) => <LiteYouTube key={v.youtubeId} id={v.youtubeId} title={v.title} start={v.startSeconds} />)}</div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex items-end justify-between"><h2 className="text-2xl font-extrabold text-deep">Bài viết chuyên sâu</h2><Link to="/kien-thuc" className="text-sm font-bold text-leaf">Bản đồ kiến thức →</Link></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{arts?.items.map((a) => <ArticleCard key={a.slug} a={a} />)}</div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="rounded-3xl bg-deep p-8 text-white md:flex md:items-center md:justify-between md:gap-8">
          <div><h2 className="text-2xl font-extrabold">Đã hiểu rồi, muốn dùng thử?</h2><p className="mt-2 text-[#d5ead6]">Được tư vấn cách bắt đầu, liều hợp thể trạng và hàng nhập khẩu rõ nguồn gốc.</p></div>
          <ConsultButton medium="home-bottom" className="mt-5 md:mt-0" />
        </div>
      </section>
    </main>
  );
}
