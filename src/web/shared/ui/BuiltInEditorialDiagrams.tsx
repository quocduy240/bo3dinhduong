import { useState } from "react";
import { Link } from "react-router";
import type { PublicDiagramDto } from "@shared/mermaidRpc";
import { ImageViewer } from "./ImageViewer";

export type BuiltInDiagramKey = "daily-schedule" | "quality-chain" | "editorial-pipeline";

export interface BuiltInDiagramMeta {
  key: BuiltInDiagramKey;
  slug: string;
  title: string;
  subtitle: string;
  caption: string;
  relatedTo: string;
  relatedLabel: string;
  matchSlugs: string[];
  matchKeywords: string[];
}

export const BUILT_IN_DIAGRAMS: BuiltInDiagramMeta[] = [
  {
    key: "daily-schedule",
    slug: "bo3-lich-uong-ngay",
    title: "Lịch phối hợp Bộ 3 dinh dưỡng xanh trong ngày",
    subtitle: "Nhịp sinh hoạt sáng – trưa – chiều & lưu ý tuần đầu làm quen",
    caption: "Gợi ý sắp xếp Organic Greens, Cỏ lúa mì non và Tảo Spirulina Chlorella trong ngày kèm nhánh thận trọng.",
    relatedTo: "/bai-viet/huong-dan-dung-bo-3",
    relatedLabel: "Đọc hướng dẫn dùng Bộ 3",
    matchSlugs: ["bo3-lich-uong-ngay", "lich-uong-bo-3", "cach-dung-bo-3"],
    matchKeywords: ["lich uong", "lich dung", "huong dan dung", "tuan dau"],
  },
  {
    key: "quality-chain",
    slug: "bo3-chuoi-chat-luong",
    title: "Chuỗi 6 bước kiểm soát chất lượng từ vùng nuôi đến ly nước",
    subtitle: "Tiêu chuẩn canh tác hữu cơ, phá vách tế bào, kiểm nghiệm độc lập & cGMP",
    caption: "Sáu mắt xích quyết định độ tinh khiết và độ an toàn của tảo, cỏ lúa mì non và bột rau xanh.",
    relatedTo: "/bai-viet/spirulina-chlorella#chon-tao",
    relatedLabel: "Đọc tiêu chuẩn chọn tảo & kiểm nghiệm",
    matchSlugs: ["bo3-chuoi-chat-luong", "chuoi-chat-luong", "kiem-nghiem-bo-3"],
    matchKeywords: ["chuoi chat luong", "kiem nghiem", "cgmp", "coa"],
  },
  {
    key: "editorial-pipeline",
    slug: "bo3-quy-trinh-bien-soan",
    title: "Quy trình biên soạn có kiểm duyệt & Thang 5 mức bằng chứng",
    subtitle: "Từ nguồn PubMed / USDA / nhãn gốc đến bài viết đã kiểm chứng",
    caption: "Không có nội dung nào tự đăng: mọi tóm tắt nghiên cứu đều qua bước đọc đối chiếu và gắn mức bằng chứng.",
    relatedTo: "/thu-vien-tai-lieu",
    relatedLabel: "Mở thư viện tài liệu khoa học",
    matchSlugs: ["bo3-quy-trinh-bien-soan", "quy-trinh-bien-soan", "thap-bang-chung"],
    matchKeywords: ["bien soan", "bang chung", "pubmed", "kiem duyet"],
  },
];

/** Sơ đồ 1: Lịch phối hợp Bộ 3 trong ngày (SVG biên tập chuẩn tiếng Việt). */
export function DailyScheduleSvg() {
  return (
    <svg
      viewBox="0 0 920 340"
      role="img"
      aria-label="Sơ đồ lịch phối hợp Bộ 3 dinh dưỡng xanh trong ngày"
      className="h-auto w-full"
    >
      <rect width="920" height="340" rx="16" fill="#FBF9F5" />
      {/* Đường trục chính */}
      <line x1="88" y1="120" x2="832" y2="120" stroke="#16452A" strokeOpacity="0.2" strokeWidth="2.5" strokeDasharray="6 6" />

      {/* Bước 1: Buổi sáng */}
      <g transform="translate(28, 40)">
        <rect width="264" height="164" rx="14" fill="#FFFFFF" stroke="#16452A" strokeOpacity="0.18" strokeWidth="1.5" />
        <text x="20" y="30" fill="#3A8A27" fontSize="12" fontWeight="700">01 · BUỔI SÁNG</text>
        <text x="20" y="54" fill="#16452A" fontSize="17" fontWeight="800">Ly xanh khởi động ngày mới</text>
        <text x="20" y="80" fill="#44403C" fontSize="13">• 1 muỗng Organic Greens (39 thực vật)</text>
        <text x="20" y="102" fill="#44403C" fontSize="13">• Pha 200–250 ml nước mát / ấm nhẹ</text>
        <text x="20" y="124" fill="#44403C" fontSize="13">• Bổ sung vi chất, chất xơ &amp; lợi khuẩn</text>
        <text x="20" y="148" fill="#78716C" fontSize="11.5">Không pha bằng nước sôi để giữ sắc tố</text>
      </g>

      {/* Mũi tên 1 -> 2 */}
      <path d="M298 120 L322 120" stroke="#3A8A27" strokeWidth="2.5" strokeLinecap="round" />
      <polygon points="326,120 317,114 317,126" fill="#3A8A27" />

      {/* Bước 2: Giữa sáng / Trưa */}
      <g transform="translate(328, 40)">
        <rect width="264" height="164" rx="14" fill="#FFFFFF" stroke="#16452A" strokeOpacity="0.18" strokeWidth="1.5" />
        <text x="20" y="30" fill="#3A8A27" fontSize="12" fontWeight="700">02 · GIỮA SÁNG HOẶC TRƯA</text>
        <text x="20" y="54" fill="#16452A" fontSize="17" fontWeight="800">Tăng diệp lục từ lá non</text>
        <text x="20" y="80" fill="#44403C" fontSize="13">• 1 muỗng (3 g) Cỏ lúa mì non</text>
        <text x="20" y="102" fill="#44403C" fontSize="13">• Lắc bình hoặc khuấy tan cùng nước</text>
        <text x="20" y="124" fill="#44403C" fontSize="13">• Hoặc gộp cùng ly Greens buổi sáng</text>
        <text x="20" y="148" fill="#78716C" fontSize="11.5">Linh hoạt theo lịch làm việc &amp; khẩu vị</text>
      </g>

      {/* Mũi tên 2 -> 3 */}
      <path d="M598 120 L622 120" stroke="#3A8A27" strokeWidth="2.5" strokeLinecap="round" />
      <polygon points="626,120 617,114 617,126" fill="#3A8A27" />

      {/* Bước 3: Theo bữa ăn */}
      <g transform="translate(628, 40)">
        <rect width="264" height="164" rx="14" fill="#FFFFFF" stroke="#16452A" strokeOpacity="0.18" strokeWidth="1.5" />
        <text x="20" y="30" fill="#2B7A8A" fontSize="12" fontWeight="700">03 · TRƯỚC HOẶC CÙNG BỮA ĂN</text>
        <text x="20" y="54" fill="#16452A" fontSize="17" fontWeight="800">Tảo Spirulina &amp; Chlorella</text>
        <text x="20" y="80" fill="#44403C" fontSize="13">• 6 viên (3 g)/ngày chia 1–2 lần</text>
        <text x="20" y="102" fill="#44403C" fontSize="13">• Uống kèm đủ nước lọc ấm</text>
        <text x="20" y="124" fill="#44403C" fontSize="13">• Bổ sung đạm thực vật &amp; phycocyanin</text>
        <text x="20" y="148" fill="#78716C" fontSize="11.5">Tuần đầu nên bắt đầu nửa liều để quen</text>
      </g>

      {/* Nhánh lưu ý an toàn phía dưới */}
      <g transform="translate(28, 228)">
        <rect width="420" height="84" rx="12" fill="#EEF5EA" stroke="#3A8A27" strokeOpacity="0.25" strokeWidth="1.2" />
        <text x="18" y="28" fill="#16452A" fontSize="13" fontWeight="800">Nguyên tắc nền: Bổ sung, không thay rau tươi</text>
        <text x="18" y="50" fill="#44403C" fontSize="12.5">Kết hợp bữa ăn nhiều thực vật nguyên bản, uống đủ nước</text>
        <text x="18" y="68" fill="#44403C" fontSize="12.5">và giữ nhịp ngủ nghỉ điều độ để hấp thu bền vững.</text>
      </g>

      <g transform="translate(472, 228)">
        <rect width="420" height="84" rx="12" fill="#FFF7ED" stroke="#B45309" strokeOpacity="0.3" strokeWidth="1.2" />
        <text x="18" y="28" fill="#9A3412" fontSize="13" fontWeight="800">Lưu ý an toàn — Nhóm nên hỏi bác sĩ trước</text>
        <text x="18" y="50" fill="#57534E" fontSize="12.5">Người đang dùng thuốc chống đông máu (nhạy vitamin K),</text>
        <text x="18" y="68" fill="#57534E" fontSize="12.5">phụ nữ mang thai, bệnh tự miễn hoặc đang điều trị bệnh nền.</text>
      </g>
    </svg>
  );
}

/** Sơ đồ 2: Chuỗi kiểm soát chất lượng 6 bước. */
export function QualityChainSvg() {
  const steps = [
    ["01", "Nguồn nuôi trồng", "Đất, nước hữu cơ sạch", "Không thuốc trừ sâu"],
    ["02", "Thu hoạch đúng lúc", "Lá non trước tạo hạt", "Tảo đạt mật độ chuẩn"],
    ["03", "Phá vách & sấy lạnh", "Chlorella phá vách", "Giữ trọn sắc tố xanh"],
    ["04", "Kiểm nghiệm độc lập", "Kim loại nặng & vi sinh", "Sàng lọc microcystin"],
    ["05", "Đóng gói chuẩn cGMP", "Quy chuẩn FDA 21 CFR 111", "Có số lô & hạn truy xuất"],
    ["06", "Đến tay người dùng", "Đối chiếu nhãn gốc", "Bảo quản khô mát kín"],
  ] as const;

  return (
    <svg
      viewBox="0 0 920 276"
      role="img"
      aria-label="Sơ đồ chuỗi 6 bước kiểm soát chất lượng Bộ 3 dinh dưỡng xanh"
      className="h-auto w-full"
    >
      <rect width="920" height="276" rx="16" fill="#FBF9F5" />
      {steps.map(([num, title, line1, line2], idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = 26 + col * 298;
        const y = 26 + row * 124;
        const highlight = idx === 3 || idx === 4;
        return (
          <g key={num} transform={`translate(${x}, ${y})`}>
            <rect
              width="272"
              height="100"
              rx="12"
              fill={highlight ? "#EEF5EA" : "#FFFFFF"}
              stroke="#16452A"
              strokeOpacity={highlight ? 0.35 : 0.16}
              strokeWidth="1.5"
            />
            <text x="16" y="29" fill="#3A8A27" fontSize="12" fontWeight="800">
              BƯỚC {num}
            </text>
            <text x="16" y="51" fill="#16452A" fontSize="15.5" fontWeight="800">
              {title}
            </text>
            <text x="16" y="72" fill="#44403C" fontSize="12.5">
              {line1}
            </text>
            <text x="16" y="90" fill="#78716C" fontSize="12">
              {line2}
            </text>
            {/* Mũi tên ngang trong cùng hàng */}
            {col < 2 && (
              <>
                <line x1="276" y1="50" x2="292" y2="50" stroke="#3A8A27" strokeWidth="2" />
                <polygon points="296,50 288,45 288,55" fill="#3A8A27" />
              </>
            )}
          </g>
        );
      })}
      {/* Mũi tên nối hàng 1 -> hàng 2 */}
      <path
        d="M760 128 L760 138 L162 138 L162 148"
        fill="none"
        stroke="#16452A"
        strokeOpacity="0.3"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <polygon points="162,150 157,142 167,142" fill="#3A8A27" />
    </svg>
  );
}

/** Sơ đồ 3: Quy trình biên soạn PubMed → AI nháp → Duyệt tay & Thang 5 mức bằng chứng. */
export function EditorialPipelineSvg() {
  const levels = [
    ["Khá vững", "#1B6B3A", 210, "Phân tích gộp & nhiều RCT nhất quán"],
    ["Trung bình", "#3A8A27", 172, "Thử nghiệm lớn, hiệu ứng còn khác nhau"],
    ["Hạn chế", "#B45309", 134, "Ít thử nghiệm, cỡ mẫu nhỏ, ngắn ngày"],
    ["Rất hạn chế", "#A23B1C", 96, "Thí điểm, mô hình động vật / tế bào"],
    ["Quan điểm", "#6B7D8C", 74, "Sách, thực dưỡng — tham khảo, không là bằng chứng"],
  ] as const;

  return (
    <svg
      viewBox="0 0 920 332"
      role="img"
      aria-label="Sơ đồ quy trình biên soạn kiểm duyệt và thang 5 mức bằng chứng khoa học"
      className="h-auto w-full"
    >
      <rect width="920" height="332" rx="16" fill="#FBF9F5" />

      {/* Cột trên: 4 bước quy trình kiểm duyệt */}
      <text x="26" y="34" fill="#3A8A27" fontSize="12" fontWeight="800">
        A · QUY TRÌNH CẬP NHẬT NỘI DUNG CÓ KIỂM DUYỆT
      </text>
      {[
        ["01. Nguồn gốc", "PubMed, USDA,", "WHO & nhãn thật"],
        ["02. AI tóm tắt nháp", "Tự gom bài mới mỗi tuần", "vào hàng chờ riêng"],
        ["03. Duyệt thủ công", "Duy Vo đối chiếu nguồn", "& quy định TPCN"],
        ["04. Công bố minh bạch", "Ghi ngày cập nhật", "& mức bằng chứng"],
      ].map(([t, l1, l2], i) => {
        const x = 26 + i * 222;
        return (
          <g key={t} transform={`translate(${x}, 48)`}>
            <rect
              width="200"
              height="86"
              rx="12"
              fill={i === 2 ? "#EEF5EA" : "#FFFFFF"}
              stroke="#16452A"
              strokeOpacity={i === 2 ? 0.35 : 0.16}
              strokeWidth="1.5"
            />
            <text x="14" y="28" fill="#16452A" fontSize="14" fontWeight="800">
              {t}
            </text>
            <text x="14" y="50" fill="#44403C" fontSize="12">
              {l1}
            </text>
            <text x="14" y="68" fill="#78716C" fontSize="12">
              {l2}
            </text>
            {i < 3 && (
              <>
                <line x1="204" y1="43" x2="216" y2="43" stroke="#3A8A27" strokeWidth="2" />
                <polygon points="220,43 213,38 213,48" fill="#3A8A27" />
              </>
            )}
          </g>
        );
      })}

      {/* Cột dưới: Thang 5 mức bằng chứng */}
      <text x="26" y="168" fill="#3A8A27" fontSize="12" fontWeight="800">
        B · THANG 5 MỨC BẰNG CHỨNG ÁP DỤNG CHO MỌI TÀI LIỆU
      </text>
      <rect x="26" y="180" width="868" height="130" rx="12" fill="#FFFFFF" stroke="#16452A" strokeOpacity="0.14" strokeWidth="1.2" />
      {levels.map(([label, color, barW, desc], idx) => {
        const y = 198 + idx * 22;
        return (
          <g key={label} transform={`translate(44, ${y})`}>
            <text x="0" y="12" fill={color} fontSize="12.5" fontWeight="800">
              {label}
            </text>
            <rect x="108" y="2" width="220" height="11" rx="5.5" fill="#F1EFEA" />
            <rect x="108" y="2" width={barW} height="11" rx="5.5" fill={color} />
            <text x="344" y="12" fill="#44403C" fontSize="12">
              {desc}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function renderBuiltInSvg(key: BuiltInDiagramKey) {
  switch (key) {
    case "daily-schedule":
      return <DailyScheduleSvg />;
    case "quality-chain":
      return <QualityChainSvg />;
    case "editorial-pipeline":
      return <EditorialPipelineSvg />;
  }
}

interface VisualDiagramSpotlightProps {
  builtInKey: BuiltInDiagramKey;
  liveDiagram?: PublicDiagramDto | null;
  eyebrow?: string;
  showGalleryLink?: boolean;
}

/**
 * Hiển thị sơ đồ trực quan cho /kien-thuc và /cach-bien-soan:
 * - Tự ưu tiên sơ đồ/infographic live từ mermaid.duyvo.win (MERMAID_SVC) nếu đã xuất bản slug khớp.
 * - Dự phòng bằng sơ đồ SVG biên tập sắc nét cùng bộ nhận diện để trang luôn hoàn chỉnh.
 */
export function VisualDiagramSpotlight({
  builtInKey,
  liveDiagram,
  eyebrow = "Sơ đồ tóm tắt trực quan",
  showGalleryLink = true,
}: VisualDiagramSpotlightProps) {
  const meta = BUILT_IN_DIAGRAMS.find((b) => b.key === builtInKey) ?? BUILT_IN_DIAGRAMS[0]!;
  const [failedLive, setFailedLive] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);

  const useLive = Boolean(liveDiagram && liveDiagram.hasPng && !failedLive);
  const title = useLive ? liveDiagram!.title : meta.title;

  return (
    <figure className="mt-5 overflow-hidden rounded-2xl border border-black/10 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/8 px-5 py-3.5">
        <div>
          <p className="text-xs font-semibold text-leaf">
            {eyebrow}
            {useLive && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{liveDiagram!.engine === "infographic" ? "Infographic" : "Sơ đồ Mermaid"}</span>
              </>
            )}
          </p>
          <h3 className="mt-0.5 text-base font-extrabold text-deep">{title}</h3>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold">
          {useLive && (
            <>
              <button
                type="button"
                onClick={() => setViewerOpen(true)}
                className="text-deep underline-offset-4 hover:underline"
              >
                Phóng to
              </button>
              <a
                href={liveDiagram!.embedUrl}
                download={`${liveDiagram!.slug}.png`}
                className="text-soft underline-offset-4 hover:text-deep hover:underline"
              >
                Tải ảnh PNG
              </a>
            </>
          )}
          {showGalleryLink && (
            <Link to="/so-do" className="text-leaf underline-offset-4 hover:underline">
              Kho sơ đồ →
            </Link>
          )}
        </div>
      </div>

      <div className="bg-[#FBF9F5] p-3 sm:p-5">
        {useLive ? (
          <img
            src={liveDiagram!.embedUrl}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailedLive(true)}
            onClick={() => setViewerOpen(true)}
            className="mx-auto max-h-[540px] w-full cursor-zoom-in rounded-xl object-contain"
          />
        ) : (
          renderBuiltInSvg(builtInKey)
        )}
      </div>

      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 px-5 py-3 text-xs text-soft">
        <span>{useLive ? `Sơ đồ đồng bộ từ hệ thống trực quan Bộ 3 · Phiên bản ${liveDiagram!.version}` : meta.caption}</span>
        <Link to={meta.relatedTo} className="font-semibold text-leaf underline-offset-4 hover:underline">
          {meta.relatedLabel} →
        </Link>
      </figcaption>

      {viewerOpen && useLive && (
        <ImageViewer
          images={[{ src: liveDiagram!.embedUrl, alt: title }]}
          index={0}
          onClose={() => setViewerOpen(false)}
          onIndex={() => undefined}
        />
      )}
    </figure>
  );
}
