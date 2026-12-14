import { useMemo } from "react";
import { Link } from "react-router";
import { useSeo } from "../../shared/hooks/useSeo";
import { usePublicDiagrams } from "../../shared/hooks/usePublicDiagrams";
import { BUILT_IN_DIAGRAMS, VisualDiagramSpotlight } from "../../shared/ui/BuiltInEditorialDiagrams";
import { LEVELS } from "../library/LibraryPage";
import { YT_CHANNEL } from "../../shared/ui/config";
import { RELATIONSHIP_NOTE } from "@shared/brand";

/** Trang minh bạch: ai biên soạn, lấy thông tin từ đâu, xếp mức bằng chứng thế nào, nguyên tắc tuân thủ. */
export function EditorialPage() {
  useSeo("Cách Duy Vo biên soạn", "Ai biên soạn, nguồn thông tin, cách xếp mức bằng chứng, nguyên tắc tuân thủ quy định thực phẩm bổ sung và cách cập nhật nội dung của chuyên trang bộ 3 dinh dưỡng.");
  const { matchDiagram } = usePublicDiagrams();
  const editorialDiagram = useMemo(() => {
    const meta = BUILT_IN_DIAGRAMS[2]!;
    return matchDiagram({ slugs: meta.matchSlugs, keywords: meta.matchKeywords });
  }, [matchDiagram]);
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-xs font-bold uppercase tracking-wide text-leaf">Minh bạch</p>
      <h1 className="mt-2 text-3xl font-extrabold leading-tight text-deep sm:text-4xl">Cách Duy Vo biên soạn</h1>
      <div className="mt-6 flex items-center gap-4 rounded-3xl bg-panel p-5">
        <img src="/media/img/duy-vo-chan-dung.jpg" alt="Duy Vo" width="320" height="320" decoding="async" className="h-20 w-20 rounded-full object-cover" />
        <p className="text-[15px]"><b className="text-deep">Duy Vo</b> dùng bộ 3 hằng ngày và chia sẻ trải nghiệm thật trên kênh <a href={YT_CHANNEL} target="_blank" rel="noopener" className="font-semibold text-leaf underline">YouTube @quocduy2401</a>. Các bài viết do Duy Vo tổng hợp và nghiên cứu chuyên sâu từ các chuyên gia và tài liệu đáng tin cậy, để bà con đọc kỹ trước khi quyết định. {RELATIONSHIP_NOTE}</p>
      </div>

      <VisualDiagramSpotlight
        builtInKey="editorial-pipeline"
        liveDiagram={editorialDiagram}
        eyebrow="Sơ đồ minh bạch quy trình & bằng chứng"
      />

      <div className="prose-bo3 mt-8">
        <h2 id="nguon">Thông tin lấy từ đâu</h2>
        <ul>
          <li><strong>Nhãn sản phẩm thật</strong> do Duy Vo chụp: Supplement Facts, chứng nhận, số lô, hạn dùng, cả mẫu bao bì cũ và mới.</li>
          <li><strong>Cơ sở dữ liệu dinh dưỡng chính thống</strong>, như USDA FoodData Central của Bộ Nông nghiệp Mỹ.</li>
          <li><strong>Nghiên cứu khoa học</strong> trên PubMed và tạp chí có bình duyệt; ưu tiên phân tích gộp và thử nghiệm ngẫu nhiên.</li>
          <li><strong>Tổ chức uy tín</strong> như WHO, Viện Linus Pauling, Trung tâm Ung bướu Memorial Sloan Kettering, Dược điển Mỹ (USP).</li>
          <li><strong>Sách về dinh dưỡng và thực dưỡng</strong>, được ghi rõ là quan điểm, triết lý, không phải bằng chứng.</li>
        </ul>
        <p>Toàn bộ nguồn nằm trong <Link to="/thu-vien-tai-lieu">Thư viện tài liệu</Link>, kèm đường dẫn gốc để bà con tự kiểm tra.</p>

        <h2 id="muc-bang-chung">Cách xếp mức bằng chứng</h2>
        <div className="grp">
          {Object.entries(LEVELS).map(([k, [label, color]]) => (
            <div key={k}><b style={{ color }}>{label}</b>{{
              "kha-vung": "Nhiều thử nghiệm ngẫu nhiên hoặc phân tích gộp cho kết quả nhất quán.",
              "trung-binh": "Có phân tích gộp hoặc thử nghiệm lớn, nhưng kết quả còn khác nhau hoặc hiệu ứng nhỏ.",
              "han-che": "Ít thử nghiệm, cỡ mẫu nhỏ hoặc thời gian ngắn.",
              "rat-han-che": "Chỉ có nghiên cứu thí điểm, nghiên cứu trên động vật hoặc tế bào.",
              "quan-diem": "Sách, triết lý ăn uống, kinh nghiệm truyền thống: tham khảo, không dùng làm bằng chứng.",
            }[k]}</div>
          ))}
        </div>
        <p>Mức bằng chứng được xếp bằng quy tắc cố định theo loại nghiên cứu và cỡ mẫu, không theo cảm tính.</p>

        <h2 id="nguyen-tac">Nguyên tắc tuân thủ</h2>
        <ul>
          <li>Cả 3 sản phẩm là <strong>thực phẩm bổ sung</strong>. Sản phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.</li>
          <li>Không gán công dụng phòng hay chữa bệnh cho sản phẩm. Nghiên cứu được trình bày là nghiên cứu về <strong>thành phần</strong> (spirulina, chlorella, cỏ lúa mì, lợi khuẩn), không phải về sản phẩm thương mại.</li>
          <li>Bài theo chủ đề sức khoẻ không đặt khối tư vấn sản phẩm, không đặt video chuyên gia cạnh sản phẩm.</li>
          <li>Không có nút "Mua". Trang giới thiệu bà con tới Thực Dưỡng Phúc Thọ, cửa hàng thực dưỡng đã đăng ký với Bộ Công Thương, để được tư vấn trước khi quyết định.</li>
          <li>Minh bạch: Duy Vo là khách hàng thường xuyên, hay mua và dùng bộ 3 tại Thực Dưỡng Phúc Thọ, nên giới thiệu nơi mình tin dùng. Bà con nên tự tìm hiểu, so sánh và hỏi ý kiến chuyên môn trước khi quyết định.</li>
          <li>Trang thông tin độc lập, không phải trang chính thức của Micro Ingredients, Purely Inspired hay NOW Foods.</li>
        </ul>

        <h2 id="cap-nhat">Cập nhật nội dung thế nào</h2>
        <p>Mỗi tuần, hệ thống tự tìm nghiên cứu mới trên PubMed và dùng AI để soạn bản tóm tắt nháp. <strong>Không có nội dung nào tự đăng.</strong> Duy Vo đọc, sửa và duyệt từng mục trước khi đưa lên. Bài có thay đổi sẽ ghi ngày cập nhật và khung "Cập nhật mới từ nghiên cứu". Khi hãng đổi bao bì, ảnh thật mẫu mới được bổ sung bên cạnh mẫu cũ.</p>

        <h2 id="gop-y">Góp ý, báo sai sót</h2>
        <p>Thấy thông tin chưa đúng hoặc đã cũ, bà con nhắn qua kênh <a href={YT_CHANNEL} target="_blank" rel="noopener">YouTube Duy Vo</a> hoặc qua Thực Dưỡng Phúc Thọ. Duy Vo sẽ kiểm tra lại nguồn và sửa.</p>
        <div className="warn"><b>Miễn trừ trách nhiệm:</b> nội dung là chia sẻ kinh nghiệm cá nhân và tổng hợp từ tài liệu công khai, không phải lời khuyên y khoa, không cam kết hiệu quả. Hãy hỏi ý kiến bác sĩ khi cần.</div>
      </div>
    </main>
  );
}
