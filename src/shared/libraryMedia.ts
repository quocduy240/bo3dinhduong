export type LibraryGroupKey = "all" | "tao" | "co" | "greens" | "loi-song";
export type LibraryTopicKey = Exclude<LibraryGroupKey, "all">;

export interface LibraryIllustration {
  key: string;
  url: string;
  width: number;
  height: number;
  label: string;
  shortTitle: string;
  subtitle: string;
  alt: string;
  caption: string;
  accentHex: string;
}

export const LIBRARY_HERO_ILLUSTRATION: LibraryIllustration = {
  key: "img/library/hero.webp",
  url: "/media/img/library/hero.webp",
  width: 960,
  height: 540,
  label: "Toàn bộ thư viện",
  shortTitle: "Kho tư liệu gốc & bằng chứng khoa học",
  subtitle: "Tổng hợp nghiên cứu lâm sàng, phân tích gộp, khuyến cáo từ cơ quan y tế và sách nền tảng để người đọc tự đối chiếu.",
  alt: "Minh hoạ lưu trữ khoa học với kính hiển vi, tiêu bản tảo xoắn, cỏ lúa mì non và sổ thực vật học",
  caption: "Tư liệu phân nhóm theo thành phần sinh học và xếp hạng mức độ bằng chứng.",
  accentHex: "#16452a",
};

export const LIBRARY_TOPIC_ILLUSTRATIONS: Record<LibraryTopicKey, LibraryIllustration> = {
  tao: {
    key: "img/library/tao.webp",
    url: "/media/img/library/tao.webp",
    width: 640,
    height: 480,
    label: "Tảo",
    shortTitle: "Tảo Spirulina & Chlorella",
    subtitle: "Thành phần dinh dưỡng chuẩn USDA, thử nghiệm lâm sàng, tổng quan chuyên gia và cảnh báo an toàn vi độc tố.",
    alt: "Minh hoạ khoa học mẫu bột tảo Spirulina và vi tảo Chlorella trên lam kính và đĩa petri phòng thí nghiệm",
    caption: "Vi tảo lam & vi tảo lục — dữ liệu dinh dưỡng và kiểm nghiệm an toàn.",
    accentHex: "#1b5e4a",
  },
  co: {
    key: "img/library/co.webp",
    url: "/media/img/library/co.webp",
    width: 640,
    height: 480,
    label: "Cỏ lúa mì",
    shortTitle: "Cỏ lúa mì non (Wheatgrass)",
    subtitle: "Các thử nghiệm lâm sàng nhỏ, nghiên cứu thí điểm và đánh giá khách quan về khoảng cách giữa phòng thí nghiệm và lâm sàng.",
    alt: "Minh hoạ lá mầm cỏ lúa mì non hữu cơ đọng sương bên cốc thuỷ tinh nước ép diệp lục",
    caption: "Mầm cỏ lúa mì non — phân tách rõ bằng chứng lâm sàng và các tuyên bố truyền miệng.",
    accentHex: "#3a8a27",
  },
  greens: {
    key: "img/library/greens.webp",
    url: "/media/img/library/greens.webp",
    width: 640,
    height: 480,
    label: "Greens, diệp lục, lợi khuẩn",
    shortTitle: "Rau xanh đa dạng, diệp lục & lợi khuẩn",
    subtitle: "Nghiên cứu hệ vi sinh đường ruột (30 loại thực vật/tuần), phân tích gộp rau quả, dẫn xuất diệp lục và chủng lợi khuẩn.",
    alt: "Minh hoạ thực vật học các loại rau lá xanh đậm, bông cải, thảo mộc và ống nghiệm thuỷ tinh",
    caption: "Đa dạng thực vật, chlorophyllin và lợi khuẩn Bacillus coagulans.",
    accentHex: "#2f6f3e",
  },
  "loi-song": {
    key: "img/library/loi-song.webp",
    url: "/media/img/library/loi-song.webp",
    width: 640,
    height: 480,
    label: "Lối sống, sách",
    shortTitle: "Lối sống ăn uống & sách nền tảng",
    subtitle: "Các cuốn sách kinh điển về dinh dưỡng thực vật và thực dưỡng, kèm ghi chú rõ những điểm còn tranh luận học thuật.",
    alt: "Minh hoạ chồng sách khoa học dinh dưỡng bìa vải xanh rêu bên tách trà gốm và kính đọc sách",
    caption: "Tài liệu đọc mở rộng — phân biệt rõ góc nhìn sách với thử nghiệm đối chứng.",
    accentHex: "#5a6b5c",
  },
};

export const LIBRARY_TOPIC_ORDER: LibraryTopicKey[] = ["tao", "co", "greens", "loi-song"];

export const LIBRARY_MEDIA_KEYS: readonly string[] = [
  LIBRARY_HERO_ILLUSTRATION.key,
  ...LIBRARY_TOPIC_ORDER.map((k) => LIBRARY_TOPIC_ILLUSTRATIONS[k].key),
];

export const LIBRARY_MEDIA_KEY_SET: ReadonlySet<string> = new Set(LIBRARY_MEDIA_KEYS);
