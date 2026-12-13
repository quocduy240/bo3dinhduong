import type { Topic } from "@shared/contracts";

/**
 * Nội dung tĩnh của trang Bản đồ kiến thức.
 * Quy tắc: chỉ nói về thành phần và cách dùng, không nêu công dụng chữa bệnh.
 */

export const SECTIONS = [
  ["lo-trinh", "Lộ trình đọc"],
  ["bo-3", "Bộ 3 trong một bảng"],
  ["duong-chat", "Dưỡng chất"],
  ["chat-luong", "Chuỗi chất lượng"],
  ["bang-chung", "Mức bằng chứng"],
  ["hieu-lam", "Hiểu lầm thường gặp"],
  ["chu-de", "Chủ đề"],
  ["goc-nhin", "Sách và góc nhìn"],
  ["tu-dien", "Từ điển"],
] as const;

export const PATHS: { title: string; who: string; steps: [string, string][] }[] = [
  {
    title: "Mới tìm hiểu",
    who: "Chưa biết bộ 3 là gì, muốn có bức tranh tổng thể trong 20 phút.",
    steps: [
      ["Vì sao là bộ 3", "/bai-viet/vi-sao-la-bo-3"],
      ["Organic Greens: 39 loại thực vật", "/bai-viet/organic-greens"],
      ["Cỏ lúa mì non", "/bai-viet/co-lua-mi-non"],
      ["Spirulina và Chlorella", "/bai-viet/spirulina-chlorella"],
    ],
  },
  {
    title: "Bắt đầu dùng",
    who: "Đã có sản phẩm, cần liều, cách pha và lịch uống cụ thể.",
    steps: [
      ["Liều dùng từng sản phẩm", "/bai-viet/huong-dan-dung-bo-3#lieu"],
      ["Cách pha ly xanh mỗi sáng", "/bai-viet/huong-dan-dung-bo-3#cach-pha"],
      ["Tuần đầu: làm quen từ từ", "/bai-viet/huong-dan-dung-bo-3#tuan-dau"],
      ["Ai nên hỏi bác sĩ trước", "/bai-viet/huong-dan-dung-bo-3#hoi-bac-si"],
    ],
  },
  {
    title: "Muốn kiểm chứng",
    who: "Cần biết nghiên cứu nói gì và mức độ tin cậy đến đâu.",
    steps: [
      ["Nghiên cứu về tảo", "/bai-viet/spirulina-chlorella#nghien-cuu"],
      ["Nghiên cứu về cỏ lúa mì", "/bai-viet/co-lua-mi-non#nghien-cuu"],
      ["Thư viện tài liệu", "/thu-vien-tai-lieu"],
      ["Cách biên soạn và mức bằng chứng", "/cach-bien-soan"],
    ],
  },
  {
    title: "Chọn đúng hàng",
    who: "Sợ hàng giả, muốn tự đọc nhãn và kiểm tra khi nhận hàng.",
    steps: [
      ["Đọc nhãn tảo thật", "/bai-viet/spirulina-chlorella#nhan-that"],
      ["Bao bì mới và cũ", "/bai-viet/spirulina-chlorella#hai-mau-bao-bi"],
      ["Các phiên bản Organic Greens", "/bai-viet/organic-greens#cac-phien-ban"],
      ["Kiểm tra khi nhận hàng", "/bai-viet/huong-dan-dung-bo-3#bao-quan"],
    ],
  },
];

export const COMPARE = {
  cols: [
    ["Organic Greens", "/bai-viet/organic-greens"],
    ["Cỏ lúa mì non", "/bai-viet/co-lua-mi-non"],
    ["Spirulina Chlorella", "/bai-viet/spirulina-chlorella"],
  ] as [string, string][],
  rows: [
    ["Bản chất", ["Hỗn hợp 39 loại rau, cỏ, tảo, quả, kèm vitamin, khoáng và lợi khuẩn", "Lá lúa mì non thu hoạch trước khi cây tạo hạt", "Hai loại tảo, tỉ lệ 50/50, chlorella đã phá vách"]],
    ["Dạng", ["Bột, hũ 244 g hoặc 305 g", "Bột, túi 454 g", "Viên nén, túi 720 viên"]],
    ["Một lần dùng theo nhãn", ["1 muỗng", "1 muỗng 3 g", "6 viên = 3 g mỗi ngày"]],
    ["Điểm đặc trưng", ["Phổ vi chất rộng, chất xơ, lợi khuẩn dạng bào tử", "Diệp lục, chất xơ từ lá, vị cỏ nhẹ", "Đạm thực vật, phycocyanin, diệp lục"]],
    ["Vai trò trong bộ 3", ["Nền vi chất hằng ngày", "Tăng lượng lá xanh", "Đậm đặc dưỡng chất từ tảo"]],
    ["Đọc nhãn thật", ["/bai-viet/organic-greens#nhan-that", "/bai-viet/co-lua-mi-non#nhan-that", "/bai-viet/spirulina-chlorella#nhan-that"]],
  ] as [string, string[]][],
};

/** Mỗi dưỡng chất: tên, mô tả ngắn, có trong sản phẩm nào (G = Greens, C = cỏ lúa mì, T = tảo), đọc sâu. */
export const NUTRIENTS: { name: string; desc: string; in: ("G" | "C" | "T")[]; link: string; note?: string }[] = [
  { name: "Đạm thực vật", desc: "Spirulina khô có khoảng 57% là đạm, đủ các axit amin thiết yếu.", in: ["T"], link: "/bai-viet/spirulina-chlorella#dinh-duong" },
  { name: "Diệp lục", desc: "Sắc tố xanh của cây. Nhiều nhất ở chlorella, cỏ lúa mì và rau lá xanh đậm.", in: ["T", "C", "G"], link: "/bai-viet/co-lua-mi-non#thanh-phan" },
  { name: "Phycocyanin", desc: "Sắc tố xanh lam đặc trưng của spirulina, hiếm gặp ở rau thông thường.", in: ["T"], link: "/bai-viet/spirulina-chlorella#cau-tao" },
  { name: "Beta-caroten", desc: "Sắc tố cam vàng có nhiều trong tảo và rau củ màu đậm; cơ thể chuyển thành vitamin A khi cần.", in: ["T"], link: "/bai-viet/spirulina-chlorella#dinh-duong" },
  { name: "Sắt non-heme", desc: "Sắt từ thực vật. Hấp thu tốt hơn khi đi cùng vitamin C trong cùng bữa.", in: ["T", "C", "G"], link: "/bai-viet/vi-sao-la-bo-3#sat" },
  { name: "Vitamin và khoáng", desc: "Greens bổ sung 18 loại vitamin và khoáng theo % giá trị hằng ngày (DV).", in: ["G"], link: "/bai-viet/organic-greens#vi-chat" },
  { name: "Chất xơ", desc: "Từ lá, cỏ và rau trong hỗn hợp; nuôi hệ vi sinh đường ruột.", in: ["G", "C"], link: "/bai-viet/organic-greens#39-loai" },
  { name: "Lợi khuẩn bào tử", desc: "B. coagulans có vỏ bào tử nên chịu được axit dạ dày tốt hơn lợi khuẩn thường.", in: ["G"], link: "/bai-viet/organic-greens#loi-khuan" },
  { name: "Vitamin K", desc: "Có nhiều trong lá xanh và tảo.", in: ["T", "C", "G"], link: "/bai-viet/huong-dan-dung-bo-3#hoi-bac-si", note: "Người đang dùng thuốc chống đông cần hỏi bác sĩ trước." },
  { name: "Vitamin B12", desc: "Spirulina chủ yếu chứa dạng giống B12 mà cơ thể người không dùng được; lượng B12 thật ở chlorella dao động.", in: ["T"], link: "/bai-viet/spirulina-chlorella#dinh-duong", note: "Người ăn chay không nên coi tảo là nguồn B12 chính." },
];

export const PRODUCT_TAG = { G: ["Greens", "#3a8a27"], C: ["Cỏ lúa mì", "#7aa83a"], T: ["Tảo", "#2b7a8a"] } as const;

export const QUALITY_CHAIN: { step: string; desc: string; link: string }[] = [
  { step: "Nguồn nuôi trồng", desc: "Canh tác hữu cơ, nước và đất được kiểm soát, không thuốc trừ sâu tổng hợp.", link: "/bai-viet/co-lua-mi-non#thu-hoach" },
  { step: "Thu hoạch đúng lúc", desc: "Cỏ lúa mì cắt trước giai đoạn tạo hạt; tảo thu khi mật độ đạt chuẩn.", link: "/bai-viet/co-lua-mi-non#thu-hoach" },
  { step: "Phá vách và sấy", desc: "Chlorella cần phá vách cellulose; sấy nhanh ở nhiệt độ kiểm soát để giữ sắc tố.", link: "/bai-viet/spirulina-chlorella#cau-tao" },
  { step: "Kiểm nghiệm", desc: "Kim loại nặng, vi sinh và độc tố tảo lạ (microcystin) do phòng thí nghiệm độc lập kiểm tra.", link: "/bai-viet/spirulina-chlorella#chon-tao" },
  { step: "Sản xuất theo cGMP", desc: "Đóng gói theo quy chuẩn FDA 21 CFR 111, có số lô và hạn dùng truy được.", link: "/bai-viet/spirulina-chlorella#chuan-my" },
  { step: "Đến tay người dùng", desc: "Đối chiếu bao bì, số lô, hạn dùng; bảo quản nơi khô mát, đậy kín.", link: "/bai-viet/huong-dan-dung-bo-3#bao-quan" },
];

export const MYTHS: { myth: string; fact: string; link: string }[] = [
  { myth: "Uống bột xanh thì không cần ăn rau nữa.", fact: "Bột xanh chỉ bổ sung. Rau tươi vẫn cho chất xơ, nước và nhiều hợp chất mà bột không thay được.", link: "/bai-viet/vi-sao-la-bo-3#khong-thay" },
  { myth: "Càng uống nhiều càng tốt.", fact: "Nên bắt đầu liều thấp vài ngày để hệ tiêu hoá làm quen, rồi theo đúng liều trên nhãn.", link: "/bai-viet/huong-dan-dung-bo-3#tuan-dau" },
  { myth: "Tảo là nguồn vitamin B12 đáng tin cho người ăn chay.", fact: "Spirulina chủ yếu chứa dạng giống B12 không có hoạt tính. Người ăn chay cần nguồn B12 khác.", link: "/bai-viet/spirulina-chlorella#dinh-duong" },
  { myth: "Cỏ lúa mì chắc chắn có gluten.", fact: "Gluten nằm ở hạt. Lá non thu trước khi tạo hạt thường không có, nhưng người không dung nạp gluten nên chọn sản phẩm ghi rõ gluten-free.", link: "/bai-viet/co-lua-mi-non#thu-hoach" },
  { myth: "Đã ghi Organic thì không cần kiểm nghiệm.", fact: "Hữu cơ nói về cách trồng. Tảo vẫn cần kiểm kim loại nặng và độc tố vì phụ thuộc nguồn nước nuôi.", link: "/bai-viet/spirulina-chlorella#chon-tao" },
  { myth: "Tảo nào cũng như nhau.", fact: "Spirulina và chlorella khác hẳn về cấu tạo; chất lượng còn phụ thuộc nguồn nuôi, phá vách và kiểm nghiệm.", link: "/bai-viet/spirulina-chlorella#cau-tao" },
];

/** Những bài đang biên soạn theo chủ đề, để người đọc thấy lộ trình nội dung. */
export const COMING: Partial<Record<Topic, string[]>> = {
  "khoa-hoc": ["Cách đọc một nghiên cứu dinh dưỡng", "Phân tích gộp và thử nghiệm ngẫu nhiên là gì", "Vì sao nghiên cứu trên chuột chưa đủ"],
  "chat-luong": ["Đọc phiếu kiểm nghiệm (COA)", "Kim loại nặng trong tảo: nguồn gốc và giới hạn", "Ý nghĩa các con dấu USDA Organic, Non-GMO, cGMP"],
  "loi-song": ["Thực dưỡng hiện đại: ăn theo mùa, theo thể trạng", "Bữa ăn nhiều thực vật trong gia đình Việt", "Ngủ, vận động và nhịp sinh hoạt"],
  tao: ["Spirulina và chlorella: khác nhau ra sao khi vào cơ thể"],
  co: ["Tự trồng cỏ lúa mì tại nhà và so với dạng bột"],
  greens: ["Superfood là gì và không phải là gì"],
  bo3: ["Bộ 3 cho người bận rộn: chuẩn bị trong 2 phút"],
};

export const TOPIC_ICON: Record<Topic, string> = {
  tao: "🌀", co: "🌾", greens: "🥬", bo3: "🧩", "khoa-hoc": "🔬", "chat-luong": "🛡️", "loi-song": "🍲",
};
