import type { Topic, VideoDto } from "@shared/contracts";
import { parseChapters, type VideoChapter } from "@shared/videoChapters";

export interface VideoGuideMeta {
  summary: string;
  keyPoints: string[];
  audience: string;
  relatedArticle: { label: string; to: string };
  cueNote?: string;
}

export const VIDEO_TOPIC_META: Record<
  "all" | "bo3" | "tao" | "co" | "greens",
  { label: string; shortDesc: string; articleTo: string; articleLabel: string }
> = {
  all: {
    label: "Tất cả video Bộ 3",
    shortDesc: "Trọn bộ video Duy Vo chia sẻ trải nghiệm thật, cách pha và lịch dùng hằng ngày.",
    articleTo: "/bai-viet/huong-dan-dung-bo-3",
    articleLabel: "Đọc hướng dẫn dùng Bộ 3",
  },
  bo3: {
    label: "Kết hợp Bộ 3",
    shortDesc: "Cách phối hợp tảo, cỏ lúa mì non và siêu thực phẩm trong sinh hoạt hằng ngày.",
    articleTo: "/bai-viet/vi-sao-la-bo-3",
    articleLabel: "Đọc bài: Vì sao là Bộ 3",
  },
  tao: {
    label: "Tảo Spirulina",
    shortDesc: "Cấu tạo, cách dùng viên tảo và lưu ý kiểm nghiệm an toàn.",
    articleTo: "/bai-viet/spirulina-chlorella",
    articleLabel: "Đọc bài: Spirulina & Chlorella",
  },
  co: {
    label: "Cỏ lúa mì non",
    shortDesc: "Lợi ích từ lá lúa mì non, cách pha dễ uống và bằng chứng khoa học.",
    articleTo: "/bai-viet/co-lua-mi-non",
    articleLabel: "Đọc bài: Cỏ lúa mì non",
  },
  greens: {
    label: "Organic Greens",
    shortDesc: "Hỗn hợp 39 loại thực vật, chất xơ và lợi khuẩn bào tử cho người bận rộn.",
    articleTo: "/bai-viet/organic-greens",
    articleLabel: "Đọc bài: Organic Greens",
  },
};

const BY_ID: Record<string, VideoGuideMeta> = {
  I596NoA8_0Q: {
    summary: "Giới thiệu tổng quan về tảo xoắn Spirulina: thành phần đạm thực vật, sắc tố diệp lục – phycocyanin và lý do Duy Vo chọn làm một mảnh ghép trong bữa ăn hằng ngày.",
    keyPoints: [
      "Nhìn rõ thành phần dinh dưỡng cốt lõi của tảo xoắn so với rau thông thường.",
      "Cách phân biệt nguồn tảo được nuôi trồng, kiểm nghiệm an toàn và đóng gói minh bạch.",
      "Đặt đúng vai trò: bổ sung nền dinh dưỡng thực vật, không thay thế rau tươi và lối sống lành mạnh.",
    ],
    audience: "Người mới tìm hiểu về tảo xoắn Spirulina",
    relatedArticle: { label: "Spirulina và Chlorella: cấu tạo & bằng chứng", to: "/bai-viet/spirulina-chlorella" },
  },
  GbESG7OKoaI: {
    summary: "Buổi trò chuyện trực tiếp #51 của Duy Vo giải đáp các câu hỏi thường gặp từ khán giả xoay quanh tảo xoắn Spirulina, cách chọn sản phẩm và kinh nghiệm dùng thực tế.",
    keyPoints: [
      "Trả lời trực tiếp thắc mắc của người xem về mùi vị, liều làm quen và thời điểm uống.",
      "Chia sẻ kinh nghiệm đọc nhãn và kiểm tra nguồn gốc tảo để tránh hàng trôi nổi.",
      "Lưu ý thận trọng với người đang có bệnh nền hoặc đang dùng thuốc kê đơn.",
    ],
    audience: "Người muốn nghe hỏi – đáp chi tiết trước khi dùng",
    relatedArticle: { label: "Đọc nhãn tảo thật & kiểm nghiệm an toàn", to: "/bai-viet/spirulina-chlorella#nhan-that" },
  },
  "-_0899d2oCU": {
    summary: "Hướng dẫn thực hành cách uống tảo xoắn Spirulina hằng ngày: chia liều theo thể trạng, uống cùng nước ấm và cách làm quen nhẹ nhàng trong tuần đầu.",
    keyPoints: [
      "Cách bắt đầu từ liều nhỏ để hệ tiêu hoá thích nghi êm ái trước khi tăng lên liều theo nhãn.",
      "Gợi ý thời điểm uống hợp lý theo mục tiêu sinh hoạt và thói quen ăn uống.",
      "Mẹo bảo quản túi viên nén nơi khô mát, đậy kín miệng túi sau mỗi lần lấy.",
    ],
    audience: "Người đã có tảo và cần hướng dẫn uống hằng ngày",
    relatedArticle: { label: "Liều dùng và tuần đầu làm quen Bộ 3", to: "/bai-viet/huong-dan-dung-bo-3#tuan-dau" },
  },
  b0lddYOYRl0: {
    summary: "Video thực hành từng bước cách pha bột siêu thực phẩm Organic Greens và bột cỏ lúa mì non sao cho bột tan mịn, dễ uống và giữ trọn hương vị tự nhiên.",
    keyPoints: [
      "Tỷ lệ nước và cách khuấy hoặc lắc bình để bột mịn, không bị vón cục.",
      "Cách kết hợp hai loại bột xanh trong cùng một ly hoặc tách buổi sáng – chiều.",
      "Những lỗi nhỏ hay gặp khi mới pha khiến bột khó uống và cách khắc phục ngay.",
    ],
    audience: "Người bắt đầu pha ly xanh mỗi sáng",
    relatedArticle: { label: "Cách pha ly xanh mỗi sáng chi tiết", to: "/bai-viet/huong-dan-dung-bo-3#cach-pha" },
  },
  cWuoerRIyUQ: {
    summary: "Điểm qua 3 nhóm giá trị nổi bật của lá cỏ lúa mì non dưới góc nhìn dinh dưỡng thực vật: hàm lượng diệp lục, chất xơ tự nhiên và cách đưa vào nhịp ăn hằng ngày.",
    keyPoints: [
      "Vì sao lá lúa mì thu hoạch non trước khi tạo hạt có thành phần khác hẳn hạt lúa mì.",
      "Ba điểm cộng thực tế khi bổ sung ly cỏ lúa mì non đều đặn cùng chế độ ăn nhiều rau.",
      "Đối chiếu thêm nghiên cứu khoa học để hiểu đúng giới hạn của bằng chứng hiện có.",
    ],
    audience: "Người quan tâm đến cỏ lúa mì non (Wheatgrass)",
    relatedArticle: { label: "Cỏ lúa mì non: thành phần & nghiên cứu", to: "/bai-viet/co-lua-mi-non" },
  },
  LhDvIVOIsmg: {
    summary: "Gợi ý thực tế cách kết hợp thực dưỡng quen thuộc (bột sắn dây, tương tamari) cùng cỏ lúa mì non và tảo xoắn trong thực đơn thường ngày của Duy Vo.",
    keyPoints: [
      "Cách sắp xếp thời điểm dùng từng món trong ngày để cơ thể hấp thu nhẹ bụng.",
      "Giữ nguyên tinh thần thực dưỡng linh hoạt, dễ thực hiện ngay trong bếp gia đình Việt.",
      "Lắng nghe phản hồi của cơ thể và điều chỉnh lượng dùng phù hợp thời tiết, thể trạng.",
    ],
    audience: "Người yêu thích thực dưỡng hiện đại kết hợp Bộ 3",
    relatedArticle: { label: "Vì sao kết hợp Bộ 3 dinh dưỡng xanh", to: "/bai-viet/vi-sao-la-bo-3" },
  },
  "7uvyQZ9zgEA": {
    summary: "Tổng quan ngắn gọn, trực quan về bột cỏ lúa mì non Wheat Grass hữu cơ: nguồn gốc nguyên liệu, mùi vị thực tế và cách dùng tiết kiệm thời gian so với tự ép lá tươi.",
    keyPoints: [
      "So sánh sự tiện lợi giữa bột cỏ lúa mì sấy lạnh hữu cơ và việc tự trồng, tự ép tại nhà.",
      "Cách nhận diện màu xanh tự nhiên và mùi cỏ non đặc trưng khi mở túi.",
      "Lưu ý cho người nhạy cảm gluten hoặc đang dùng thuốc chống đông máu.",
    ],
    audience: "Người phân vân giữa cỏ lúa mì tươi và dạng bột",
    relatedArticle: { label: "Đọc bài đầy đủ về Cỏ lúa mì non", to: "/bai-viet/co-lua-mi-non" },
  },
  RxuiwWrY_3k: {
    summary: "Chia sẻ thực tế của Duy Vo trong những chuyến đi xa: cách duy trì nguồn rau xanh, chất xơ và lợi khuẩn nhờ bột siêu thực phẩm khi bữa ăn bên ngoài thiếu rau củ.",
    keyPoints: [
      "Giải pháp gọn nhẹ mang theo khi đi công tác, du lịch hoặc lịch trình di chuyển dày.",
      "Chỉ mất 1–2 phút pha với nước lọc để bổ sung thêm vi chất thực vật cho ngày thiếu rau.",
      "Vẫn ưu tiên chọn bữa ăn tươi lành mạnh nhất có thể khi đi xa.",
    ],
    audience: "Người hay đi công tác, du lịch, ăn uống thất thường",
    relatedArticle: { label: "Organic Greens: 39 loại thực vật & lợi khuẩn", to: "/bai-viet/organic-greens" },
  },
  I_w_cSNFaiw: {
    summary: "Thói quen giữ nhịp sinh học và bổ sung dinh dưỡng đơn giản của Duy Vo trong những giai đoạn di chuyển liên tục giữa nhiều địa phương, múi giờ và thời tiết khác nhau.",
    keyPoints: [
      "Kết hợp uống đủ nước, ngủ nghỉ điều độ và bổ sung ly rau xanh siêu thực phẩm mỗi sáng.",
      "Giữ hệ tiêu hoá ổn định khi thay đổi nguồn thức ăn liên tục nhờ chất xơ và lợi khuẩn bào tử.",
      "Tinh thần chủ động chuẩn bị trước thay vì đợi cơ thể mệt mỏi mới xử lý.",
    ],
    audience: "Người bận rộn, lịch trình thay đổi liên tục",
    relatedArticle: { label: "Hướng dẫn dùng Bộ 3 theo lịch hằng ngày", to: "/bai-viet/huong-dan-dung-bo-3" },
  },
  Bc4QOBPrTcE: {
    summary: "Hướng dẫn chi tiết cách đong muỗng, pha nước và bảo quản bột siêu thực phẩm Organic Greens để dễ uống với cả người mới lẫn người lớn tuổi trong gia đình.",
    keyPoints: [
      "Đong đúng 1 muỗng chuẩn theo nhãn, pha với nước mát hoặc nước ấm nhẹ (không dùng nước sôi).",
      "Mẹo lắc nhanh trong bình kín giúp bột tan đều, giữ hương vị dễ chịu.",
      "Lưu ý bảo quản hũ bột tránh ẩm để giữ chất lượng vitamin và lợi khuẩn.",
    ],
    audience: "Người mới mở hũ Organic Greens lần đầu",
    relatedArticle: { label: "Các phiên bản & cách đọc nhãn Organic Greens", to: "/bai-viet/organic-greens#cac-phien-ban" },
  },
  "6fOae3UI-cs": {
    summary: "Góc nhìn thực tế về việc bổ sung đa dạng vi chất thực vật và duy trì thói quen hỗ trợ cơ chế đào thải tự nhiên của cơ thể qua ăn uống, nước và chất xơ mỗi ngày.",
    keyPoints: [
      "Hiểu đúng: gan, thận và đường ruột tự đảm nhiệm việc thanh lọc khi được cấp đủ nước và chất xơ.",
      "Cách kết hợp bột rau xanh đa thực vật cùng bữa ăn ít thực phẩm siêu chế biến.",
      "Duy trì đều đặn nhẹ nhàng hằng ngày thay vì các phương pháp thải độc cực đoan.",
    ],
    audience: "Người muốn xây dựng thói quen ăn uống nhẹ bụng mỗi ngày",
    relatedArticle: { label: "Thư viện nghiên cứu về rau quả & hệ vi sinh", to: "/thu-vien-tai-lieu" },
  },
  du_MHZ_aJoo: {
    summary: "Chia sẻ về mối liên hệ giữa dinh dưỡng thực vật, giấc ngủ và nhịp sinh hoạt với vẻ tươi tắn tự nhiên của làn da — có đánh dấu sẵn đoạn Duy Vo nói về thói quen bổ sung xanh.",
    keyPoints: [
      "Tua thẳng đến mốc 13:55 để nghe phần Duy Vo chia sẻ về dinh dưỡng xanh và thói quen chăm sóc từ bên trong.",
      "Nhấn mạnh vai trò đồng thời của nước, chất xơ, giấc ngủ trước 22h–23h và tinh thần thư thái.",
      "Không thần thánh hoá sản phẩm đơn lẻ: làn da phản ánh tổng thể lối sống lâu dài.",
    ],
    audience: "Người quan tâm chăm sóc sức khoẻ & sắc vóc từ lối sống",
    relatedArticle: { label: "Bản đồ kiến thức Bộ 3 dinh dưỡng xanh", to: "/kien-thuc" },
    cueNote: "Mốc gợi ý xem nhanh từ 13:55 (đoạn nói về dinh dưỡng xanh)",
  },
  zOaIjwKjxzI: {
    summary: "Tổng kết những thói quen cốt lõi giúp mỗi gia đình chủ động chăm sóc sức khoẻ một cách giản dị, bền vững — đánh dấu sẵn mốc 15:01 vào phần thực hành thực tế.",
    keyPoints: [
      "Bắt đầu từ mốc 15:01 để nghe nhanh phần đúc kết thực hành hằng ngày dễ áp dụng.",
      "Tư duy 80/20: tập trung vài thói quen gốc rễ thay vì chạy theo quá nhiều phương pháp phức tạp.",
      "Kết hợp bữa ăn nhiều thực vật, vận động đều đặn và bổ sung gọn nhẹ khi cần thiết.",
    ],
    audience: "Người muốn nắm nhanh nguyên tắc chăm sóc sức khoẻ chủ động",
    relatedArticle: { label: "Lộ trình đọc cho người mới bắt đầu", to: "/kien-thuc#lo-trinh" },
    cueNote: "Mốc gợi ý xem nhanh từ 15:01 (phần thực hành cốt lõi)",
  },
};

export function formatVideoTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function formatVideoDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function getVideoTopicLabel(topic: Topic): string {
  if (topic in VIDEO_TOPIC_META) {
    return VIDEO_TOPIC_META[topic as keyof typeof VIDEO_TOPIC_META].label;
  }
  return "Bộ 3 dinh dưỡng";
}

export function getVideoGuide(video: VideoDto): VideoGuideMeta & { chapters: VideoChapter[] } {
  const chapters = video.description ? parseChapters(video.description) : [];
  const preset = BY_ID[video.youtubeId];
  if (preset) {
    return { ...preset, chapters };
  }

  const topicInfo =
    video.topic in VIDEO_TOPIC_META
      ? VIDEO_TOPIC_META[video.topic as keyof typeof VIDEO_TOPIC_META]
      : VIDEO_TOPIC_META.bo3;

  const cleanDesc = (video.description ?? "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return {
    summary:
      cleanDesc.length >= 24
        ? `${cleanDesc.slice(0, 220)}${cleanDesc.length > 220 ? "…" : ""}`
        : `Video mới từ kênh Duy Vo (@quocduy2401) thuộc chủ đề ${topicInfo.label}, chia sẻ trải nghiệm thực tế và hướng dẫn áp dụng hằng ngày.`,
    keyPoints: [
      `Thuộc chuyên mục ${topicInfo.label} trên kênh chính thức @quocduy2401.`,
      "Nội dung dựa trên trải nghiệm thực tế, đối chiếu thêm tài liệu nguồn ngay trên trang.",
    ],
    audience: "Người theo dõi kiến thức Bộ 3 dinh dưỡng xanh",
    relatedArticle: { label: topicInfo.articleLabel, to: topicInfo.articleTo },
    cueNote: video.startSeconds > 0 ? `Mốc gợi ý bắt đầu từ ${formatVideoTime(video.startSeconds)}` : undefined,
    chapters,
  };
}
