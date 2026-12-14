export type PlannerExperience = "new" | "regular";
export type PlannerRoutine = "busy-morning" | "home" | "travel";
export type PlannerProduct = "greens" | "co" | "tao";
export type SafetyFlag = "anticoagulant" | "pregnant" | "gluten" | "autoimmune" | "vegan";

export interface ProtocolInput {
  experience: PlannerExperience;
  routine: PlannerRoutine;
  products: PlannerProduct[];
  safetyFlags: SafetyFlag[];
}

export interface SafetyAlert {
  flag: SafetyFlag;
  severity: "consult-doctor" | "note";
  title: string;
  detail: string;
  articleTo: string;
  articleLabel: string;
}

export interface DailySlot {
  timeLabel: string;
  title: string;
  items: string[];
  tip: string;
}

export interface RampPhase {
  days: string;
  title: string;
  detail: string;
}

export interface ProtocolPlan {
  consultDoctorRequired: boolean;
  safetyAlerts: SafetyAlert[];
  dailySlots: DailySlot[];
  weekOneRamp: RampPhase[];
  generalRules: string[];
  summaryText: string;
}

const SAFETY_LIBRARY: Record<SafetyFlag, Omit<SafetyAlert, "flag">> = {
  anticoagulant: {
    severity: "consult-doctor",
    title: "Đang dùng thuốc chống đông máu (Warfarin / thuốc nhạy vitamin K)",
    detail:
      "Tảo, cỏ lúa mì non và bột rau xanh đều chứa vitamin K tự nhiên. Bạn nên hỏi trực tiếp bác sĩ điều trị trước khi bắt đầu và không thay đổi đột ngột lượng thực phẩm giàu vitamin K hằng ngày.",
    articleTo: "/bai-viet/huong-dan-dung-bo-3#hoi-bac-si",
    articleLabel: "Đọc mục: Ai nên hỏi bác sĩ trước",
  },
  pregnant: {
    severity: "consult-doctor",
    title: "Phụ nữ mang thai hoặc đang cho con bú",
    detail:
      "Cần hỏi ý kiến bác sĩ sản khoa trước khi bổ sung thêm bột rau xanh tổng hợp hoặc tảo vi sinh, đồng thời đối chiếu bảng thành phần với vitamin tổng hợp đang dùng để tránh thừa vi chất.",
    articleTo: "/bai-viet/huong-dan-dung-bo-3#hoi-bac-si",
    articleLabel: "Xem lưu ý an toàn khi dùng Bộ 3",
  },
  autoimmune: {
    severity: "consult-doctor",
    title: "Bệnh tự miễn, bệnh nền gan/thận hoặc đang điều trị thuốc kê đơn",
    detail:
      "Một số thành phần thực vật và tảo có thể ảnh hưởng tương tác thuốc hoặc phản ứng miễn dịch ở từng cơ địa. Hãy đưa ảnh bảng thành phần Supplement Facts cho bác sĩ xem trước khi dùng.",
    articleTo: "/bai-viet/huong-dan-dung-bo-3#hoi-bac-si",
    articleLabel: "Xem hướng dẫn thận trọng theo thể trạng",
  },
  gluten: {
    severity: "note",
    title: "Nhạy cảm gluten / bệnh Celiac",
    detail:
      "Lá cỏ lúa mì non cắt trước giai đoạn tạo hạt tự nhiên không chứa gluten, nhưng người dị ứng nặng nên kiểm tra kỹ nhãn ghi rõ chứng nhận Gluten-Free để tránh nhiễm chéo từ dây chuyền sản xuất.",
    articleTo: "/bai-viet/co-lua-mi-non#thu-hoach",
    articleLabel: "Đọc mục: Cỏ lúa mì non và gluten",
  },
  vegan: {
    severity: "note",
    title: "Người ăn chay trường — lưu ý nguồn Vitamin B12",
    detail:
      "Spirulina chủ yếu chứa dạng tương tự B12 cơ thể người không dùng được; lượng B12 thật ở Chlorella dao động. Không nên coi tảo là nguồn vitamin B12 chính cho người ăn chay.",
    articleTo: "/bai-viet/spirulina-chlorella#dinh-duong",
    articleLabel: "Đọc phân tích Vitamin B12 trong tảo",
  },
};

export const PRODUCT_LABELS: Record<PlannerProduct, { name: string; fullDose: string; halfDose: string }> = {
  greens: {
    name: "Organic Greens",
    fullDose: "1 muỗng chuẩn theo nhãn (~10 g)",
    halfDose: "1/2 muỗng (~5 g)",
  },
  co: {
    name: "Cỏ lúa mì non",
    fullDose: "1 muỗng (~3 g)",
    halfDose: "1/2 muỗng (~1,5 g)",
  },
  tao: {
    name: "Tảo Spirulina & Chlorella",
    fullDose: "6 viên (~3 g)/ngày",
    halfDose: "2–3 viên/ngày",
  },
};

/**
 * Tạo lịch dùng Bộ 3 và đánh giá an toàn dựa hoàn toàn trên quy tắc minh bạch từ nhãn thật & bài trụ cột.
 * Không gán công dụng phòng hay chữa bệnh.
 */
export function buildProtocolPlan(input: ProtocolInput): ProtocolPlan {
  const products: PlannerProduct[] =
    input.products.length > 0 ? input.products : ["greens", "co", "tao"];
  const has = (p: PlannerProduct) => products.includes(p);

  const safetyAlerts: SafetyAlert[] = input.safetyFlags.map((flag) => ({
    flag,
    ...SAFETY_LIBRARY[flag],
  }));
  const consultDoctorRequired = safetyAlerts.some((a) => a.severity === "consult-doctor");

  const dailySlots: DailySlot[] = [];
  const isNew = input.experience === "new";

  if (input.routine === "busy-morning") {
    const morningItems: string[] = [];
    if (has("greens")) {
      morningItems.push(
        `Organic Greens: ${isNew ? PRODUCT_LABELS.greens.halfDose : PRODUCT_LABELS.greens.fullDose}`,
      );
    }
    if (has("co")) {
      morningItems.push(
        `Cỏ lúa mì non: ${isNew ? PRODUCT_LABELS.co.halfDose : PRODUCT_LABELS.co.fullDose} (có thể lắc chung trong cùng 1 bình 350 ml để tiết kiệm thời gian)`,
      );
    }
    if (morningItems.length > 0) {
      dailySlots.push({
        timeLabel: "07:00 – 08:30 · Sau ăn sáng hoặc mang theo đi làm",
        title: "Ly xanh gọn trong 2 phút",
        items: morningItems,
        tip: "Dùng bình lắc với nước mát hoặc ấm nhẹ (không dùng nước sôi). Uống ngay sau khi lắc mịn.",
      });
    }
    if (has("tao")) {
      dailySlots.push({
        timeLabel: "12:00 – 13:00 · Sau bữa trưa (hoặc chia sáng & trưa)",
        title: "Tảo Spirulina & Chlorella dạng viên tiện lợi",
        items: [
          `Uống ${isNew ? "3 viên" : "6 viên (3 g)"} cùng 1 ly nước lọc ấm đầy.`,
          "Dễ mang theo hộp nhỏ tại bàn làm việc, không cần pha chế.",
        ],
        tip: "Nếu mới bắt đầu, uống sau bữa ăn no để bụng cảm thấy êm ái hơn.",
      });
    }
  } else if (input.routine === "travel") {
    if (has("greens") || has("co")) {
      const items: string[] = [];
      if (has("greens")) {
        items.push(`Organic Greens: ${isNew ? PRODUCT_LABELS.greens.halfDose : PRODUCT_LABELS.greens.fullDose}`);
      }
      if (has("co")) {
        items.push(`Cỏ lúa mì non: ${isNew ? PRODUCT_LABELS.co.halfDose : PRODUCT_LABELS.co.fullDose}`);
      }
      dailySlots.push({
        timeLabel: "Buổi sáng tại khách sạn · trước khi di chuyển",
        title: "Bù rau xanh cho ngày di chuyển thiếu rau tươi",
        items,
        tip: "Chiết lượng bột đủ số ngày đi vào hũ kín chống ẩm; pha với nước suối mát trong bình lắc cầm tay.",
      });
    }
    if (has("tao")) {
      dailySlots.push({
        timeLabel: "Bữa trưa hoặc bữa tối nhẹ khi đi đường",
        title: "Tảo viên nén gọn nhẹ trong hành lý",
        items: [
          `Uống ${isNew ? "3 viên" : "6 viên"} cùng nước lọc sau bữa ăn.`,
          "Giữ nhịp bổ sung đều mà không cần tìm đồ pha chế trên đường.",
        ],
        tip: "Đậy kín miệng túi/hũ viên ngay sau khi lấy để tránh ẩm mốc khi thay đổi thời tiết.",
      });
    }
  } else {
    // routine === "home"
    if (has("greens")) {
      dailySlots.push({
        timeLabel: "07:30 – 09:00 · Sau bữa sáng 30 phút",
        title: "Ly Organic Greens tạo nền vi chất & lợi khuẩn",
        items: [
          `Pha ${isNew ? PRODUCT_LABELS.greens.halfDose : PRODUCT_LABELS.greens.fullDose} với 250–300 ml nước mát hoặc ấm nhẹ.`,
        ],
        tip: "Khuấy đều hoặc lắc nhẹ 15 giây, uống chậm từng ngụm.",
      });
    }
    if (has("co")) {
      dailySlots.push({
        timeLabel: "14:30 – 16:00 · Xế chiều (hoặc ghép ly sáng)",
        title: "Ly Cỏ lúa mì non tăng diệp lục & chất xơ lá",
        items: [
          `Pha ${isNew ? PRODUCT_LABELS.co.halfDose : PRODUCT_LABELS.co.fullDose} với 200–250 ml nước lọc mát.`,
        ],
        tip: "Tách riêng buổi chiều giúp vị thanh nhẹ, thay thế đồ uống nhiều đường buổi xế.",
      });
    }
    if (has("tao")) {
      dailySlots.push({
        timeLabel: "Trưa & Chiều · Sau bữa ăn chính",
        title: "Tảo Spirulina & Chlorella chia 2 lần trong ngày",
        items: [
          isNew
            ? "Ngày đầu: 2–3 viên sau bữa trưa cùng 1 ly nước đầy."
            : "Duy trì: 3 viên sau bữa trưa + 3 viên sau bữa chiều/tối (tổng 6 viên = 3 g/ngày).",
        ],
        tip: "Uống đủ 1,5–2 lít nước trong ngày giúp hệ tiêu hoá thoải mái khi tăng chất xơ và đạm thực vật.",
      });
    }
  }

  const weekOneRamp: RampPhase[] = isNew
    ? [
        {
          days: "Ngày 1 – 2",
          title: "Khởi động nhẹ (50% liều nhãn)",
          detail: `Dùng 1/2 lượng khuyến nghị (${products.map((p) => `${PRODUCT_LABELS[p].name}: ${PRODUCT_LABELS[p].halfDose}`).join(" · ")}) sau bữa ăn để hệ tiêu hoá làm quen.`,
        },
        {
          days: "Ngày 3 – 4",
          title: "Quan sát cơ thể & tăng nhẹ (75% liều)",
          detail: "Nếu bụng nhẹ, tiêu hoá bình thường, tăng dần lượng bột lên 3/4 muỗng và tảo lên 4 viên/ngày. Uống thêm 1–2 ly nước lọc.",
        },
        {
          days: "Ngày 5 – 7",
          title: "Ổn định theo liều nhãn gốc",
          detail: `Chuyển lên liều tiêu chuẩn trên nhãn (${products.map((p) => `${PRODUCT_LABELS[p].name}: ${PRODUCT_LABELS[p].fullDose}`).join(" · ")}). Không cần uống vượt liều khuyến nghị.`,
        },
      ]
    : [
        {
          days: "Duy trì hằng ngày",
          title: "Đều đặn đúng liều nhãn, không tăng quá mức",
          detail: `Giữ nhịp ổn định mỗi ngày với ${products.map((p) => `${PRODUCT_LABELS[p].name} (${PRODUCT_LABELS[p].fullDose})`).join(" · ")}. Nếu nghỉ dài ngày rồi dùng lại, nên làm quen 2 ngày ở nửa liều.`,
        },
      ];

  const generalRules = [
    "Không pha bột xanh bằng nước sôi trên 50°C để bảo toàn hương vị, sắc tố và lợi khuẩn.",
    "Uống đủ nước lọc trong ngày và vẫn duy trì bữa ăn có rau củ tươi nguyên bản.",
    "Đậy kín nắp/miệng túi ngay sau khi lấy, bảo quản nơi khô ráo, thoáng mát, tránh nắng trực tiếp.",
    "Thực phẩm bổ sung không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.",
  ];

  const routineLabel: Record<PlannerRoutine, string> = {
    "busy-morning": "Sáng bận đi làm",
    home: "Ở nhà chủ động giờ",
    travel: "Hay đi công tác / di chuyển",
  };

  const summaryLines = [
    `[LỊCH BỘ 3 DINH DƯỠNG XANH — CÁ NHÂN HOÁ]`,
    `• Kinh nghiệm: ${isNew ? "Mới bắt đầu (cần lịch làm quen 7 ngày)" : "Đã quen dùng"}`,
    `• Nhịp sinh hoạt: ${routineLabel[input.routine]}`,
    `• Sản phẩm chọn: ${products.map((p) => PRODUCT_LABELS[p].name).join(", ")}`,
    consultDoctorRequired
      ? `• LƯU Ý AN TOÀN: Có yếu tố cần hỏi bác sĩ trước (${safetyAlerts
          .filter((a) => a.severity === "consult-doctor")
          .map((a) => a.title)
          .join("; ")}).`
      : `• Lưu ý an toàn: ${safetyAlerts.length ? safetyAlerts.map((a) => a.title).join("; ") : "Không ghi nhận cờ đặc biệt."}`,
    "",
    ...dailySlots.map((s) => `- ${s.timeLabel}: ${s.title} (${s.items.join(" ")})`),
    "",
    "Nguồn tham khảo: https://bo3dinhduong.duyvo.win/lap-lich",
  ];

  return {
    consultDoctorRequired,
    safetyAlerts,
    dailySlots,
    weekOneRamp,
    generalRules,
    summaryText: summaryLines.join("\n"),
  };
}
