import { buildMermaidEditorUrl } from "./mermaidRpc";

export interface Bo3DiagramPreset {
  slug: string;
  articleSlug: string;
  articlePath: string;
  title: string;
  caption: string;
  summary: string;
  starterMermaid: string;
}

/**
 * Bộ 5 sơ đồ chuẩn cho 5 bài viết lõi trên bo3dinhduong.duyvo.win.
 * Mở trực tiếp bằng chế độ vẽ tay (rough: true) trên https://mermaid.duyvo.win/,
 * chọn dự án `bo3dinhduong` và lưu đúng slug để tự động đồng bộ qua MERMAID_SVC.
 */
export const BO3_CORE_DIAGRAM_PRESETS: Bo3DiagramPreset[] = [
  {
    slug: "bo3-ban-do-bo-tro",
    articleSlug: "vi-sao-la-bo-3",
    articlePath: "/bai-viet/vi-sao-la-bo-3",
    title: "Bản đồ bổ trợ 3 chân kiềng Bộ 3 dinh dưỡng xanh",
    caption: "Ba vai trò bổ trợ nhau: Tảo (đạm/sắt), Cỏ lúa mì non (diệp lục/xơ) và Organic Greens (39 thực vật & lợi khuẩn).",
    summary: "Sơ đồ 3 chân kiềng giải thích vì sao ba sản phẩm không trùng nhau mà bù đắp lẫn nhau.",
    starterMermaid: `flowchart TD
  ROOT["BỘ 3 DINH DƯỠNG XANH<br/>Hiểu đúng để dùng đúng"]
  ROOT --> TAO["1. Tảo Spirulina + Chlorella<br/>Đạm thực vật · Sắt · Diệp lục<br/>720 viên · Tỷ lệ 50/50 phá vách"]
  ROOT --> CO["2. Cỏ lúa mì non hữu cơ<br/>Chất xơ lá xanh · Kali · Enzyme<br/>454 g · Nguyên lá · Không gluten"]
  ROOT --> GREENS["3. Organic Greens<br/>39 siêu thực phẩm · 18 vi chất<br/>Lợi khuẩn B. coagulans"]
  TAO --> GOAL["Bổ sung thực vật đa dạng hằng ngày<br/>Thực phẩm bổ sung · Không thay thế thuốc"]
  CO --> GOAL
  GREENS --> GOAL`,
  },
  {
    slug: "bo3-lich-uong-ngay",
    articleSlug: "huong-dan-dung-bo-3",
    articlePath: "/bai-viet/huong-dan-dung-bo-3",
    title: "Lịch dùng Bộ 3 trong ngày & Tuần đầu làm quen",
    caption: "Gợi ý khung giờ sau bữa ăn sáng – trưa và lộ trình làm quen nửa liều trong 5–7 ngày đầu.",
    summary: "Timeline trong ngày: sau ăn sáng 90–120p (ly xanh 350 ml + tảo) → sau ăn trưa 90p (tảo lần 2 + 200 ml nước ấm).",
    starterMermaid: `flowchart LR
  subgraph SANG["Sau ăn sáng 90–120 phút"]
    S1["Pha ly xanh 350 ml nước nguội<br/>1 muỗng Organic Greens + 1 muỗng Cỏ lúa mì"]
    S2["Uống kèm 3 viên Tảo lần 1"]
    S1 --> S2
  end
  subgraph TRUA["Sau ăn trưa 90 phút"]
    T1["Uống 3 viên Tảo lần 2<br/>kèm 200 ml nước ấm nhẹ"]
  end
  subgraph TUANDAU["Người mới: 5–7 ngày đầu"]
    N1["Ngày 1–3: dùng nửa liều<br/>Ngày 4–7: tăng dần lên chuẩn<br/>Cách thuốc tây ít nhất 2 giờ"]
  end
  SANG --> TRUA --> TUANDAU`,
  },
  {
    slug: "bo3-spirulina-vs-chlorella",
    articleSlug: "spirulina-chlorella",
    articlePath: "/bai-viet/spirulina-chlorella",
    title: "So sánh Spirulina vs Chlorella phá vách (tỷ lệ 50/50)",
    caption: "Điểm giống và khác giữa Spirulina và Chlorella phá vách tế bào đạt chuẩn USDA Organic.",
    summary: "So sánh hai nhánh tảo xanh-lam và tảo lục đơn bào, thành phần nổi bật và tiêu chuẩn kiểm nghiệm.",
    starterMermaid: `flowchart TD
  PAIR["TẢO SPIRULINA + CHLORELLA 50/50<br/>USDA Organic · Kiểm nghiệm kim loại nặng"]
  PAIR --> SP["Spirulina (Tảo xoắn)<br/>• Không có vách cellulose cứng<br/>• Giàu đạm thực vật & Phycocyanin<br/>• Dễ tiêu hoá"]
  PAIR --> CH["Chlorella (Tảo lục)<br/>• Cần công nghệ phá vách tế bào<br/>• Hàm lượng diệp lục cao<br/>• Chứa CGF & vi chất tự nhiên"]
  SP --> NOTE["Lưu ý B12: Spirulina chủ yếu là dạng tương tự B12<br/>Người ăn chay không coi tảo là nguồn B12 chính"]
  CH --> NOTE`,
  },
  {
    slug: "bo3-quy-trinh-co-lua-mi",
    articleSlug: "co-lua-mi-non",
    articlePath: "/bai-viet/co-lua-mi-non",
    title: "Quy trình từ cánh đồng cỏ lúa mì non đến ly nước xanh",
    caption: "Thu hoạch lá non trước khi trổ đòng (tự nhiên không gluten), sấy nhiệt thấp và pha nước mát dưới 40°C.",
    summary: "Lưu đồ 4 bước giữ trọn diệp lục, chất xơ nguyên lá và tính không chứa gluten của cỏ lúa mì non.",
    starterMermaid: `flowchart LR
  A["1. Cánh đồng hữu cơ<br/>Cắt lá non trước khi trổ đòng<br/>Chưa tạo hạt · Không gluten"] --> B["2. Làm sạch & sấy nhiệt thấp<br/>Giữ nguyên lá, màu xanh tự nhiên<br/>Không đường · Không phẩm màu"]
  B --> C["3. Nghiền mịn & đóng túi zip<br/>454 g · Đủ nhãn USDA Organic<br/>In phun LOT# & hạn dùng"]
  C --> D["4. Pha uống hằng ngày<br/>1 muỗng với 250–350 ml nước nguội<br/>Không dùng nước sôi"]`,
  },
  {
    slug: "bo3-39-thuc-vat-loi-khuan",
    articleSlug: "organic-greens",
    articlePath: "/bai-viet/organic-greens",
    title: "Bản đồ 39 thực vật hữu cơ & Lợi khuẩn trong Organic Greens",
    caption: "Phân nhóm rau lá xanh, trái cây chống oxy hoá, 18 vitamin-khoáng chất và lợi khuẩn Bacillus coagulans.",
    summary: "Mindmap phân nhóm thành phần Purely Inspired Organic Greens và mục tiêu đa dạng 30 loại thực vật/tuần.",
    starterMermaid: `mindmap
  root((Organic Greens<br/>USDA Organic · CCOF))
    Nhóm rau lá & cỏ xanh
      Cỏ lúa mì & lúa mạch non
      Cải xoăn, rau bina, bông cải
      Tảo Spirulina & Chlorella
    Nhóm trái cây & củ quả
      Việt quất, mâm xôi, nam việt quất
      Cà rốt, củ dền, cà chua
    Vi chất & Tiêu hoá
      18 vitamin và khoáng chất
      Lợi khuẩn Bacillus coagulans
      Bổ trợ mục tiêu 30 thực vật/tuần`,
  },
];

export function buildPresetEditorUrl(preset: Bo3DiagramPreset): string {
  return buildMermaidEditorUrl(preset.starterMermaid, { rough: true });
}
