import { Link } from "react-router";
import { YT_CHANNEL } from "./config";
import { RELATIONSHIP_NOTE } from "@shared/brand";

/** Hộp tác giả cuối bài: ai viết, vì sao, cập nhật khi nào, xem cách biên soạn. */
export function AuthorBox({ updatedAt }: { updatedAt: string }) {
  return (
    <section className="mt-10 flex gap-4 rounded-3xl border border-black/10 bg-white p-5">
      <img src="/media/img/duy-vo-chan-dung.jpg" alt="Duy Vo" width="320" height="320" loading="lazy" decoding="async" className="h-16 w-16 shrink-0 rounded-full object-cover sm:h-20 sm:w-20" />
      <div className="min-w-0 text-[15px]">
        <p className="text-xs font-bold uppercase tracking-wide text-leaf">Biên soạn</p>
        <b className="text-lg text-deep">Duy Vo</b>
        <p className="mt-1 text-soft">Bài viết do Duy Vo tổng hợp và nghiên cứu chuyên sâu từ các chuyên gia và tài liệu đáng tin cậy: nhãn sản phẩm thật, cơ sở dữ liệu dinh dưỡng, nghiên cứu khoa học, có ghi nguồn và mức bằng chứng. {RELATIONSHIP_NOTE} Kênh YouTube @quocduy2401.</p>
        <p className="mt-2 text-xs text-soft">Cập nhật lần cuối: {new Date(updatedAt).toLocaleDateString("vi-VN")}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">
          <Link to="/cach-bien-soan" className="text-leaf underline">Cách Duy Vo biên soạn</Link>
          <a href={YT_CHANNEL} target="_blank" rel="noopener" className="text-leaf underline">Kênh YouTube</a>
          <Link to="/giao-luu" className="text-leaf underline">Giao lưu với Duy Vo</Link>
          <Link to="/tai-tro" className="text-[#c2410c] underline">Tài trợ Duy Vo</Link>
        </div>
      </div>
    </section>
  );
}
