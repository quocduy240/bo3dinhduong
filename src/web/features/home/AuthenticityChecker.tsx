import { useMemo, useState } from "react";
import { Link } from "react-router";
import { track } from "../../shared/api/client";
import { ImageViewer, type ViewerImage } from "../../shared/ui/ImageViewer";
import { Wm } from "../../shared/ui/Wm";

type ProductKey = "tao" | "co-lua-mi" | "organic-greens";

interface CheckProduct {
  key: ProductKey;
  tabLabel: string;
  fullName: string;
  articleHref: string;
  articleLabel: string;
  images: (ViewerImage & { caption: string; width: number; height: number })[];
  checks: { id: string; title: string; detail: string }[];
}

const CHECK_PRODUCTS: CheckProduct[] = [
  {
    key: "tao",
    tabLabel: "Tảo Spirulina Chlorella",
    fullName: "Tảo Micro Ingredients Spirulina + Chlorella (720 viên)",
    articleHref: "/bai-viet/spirulina-chlorella#hai-mau-bao-bi",
    articleLabel: "Xem bài phân tích hai mẫu bao bì tảo",
    images: [
      {
        src: "/media/img/tao-mi-mau-cu-truoc.jpg",
        alt: "Tảo Micro Ingredients mẫu cũ chụp thực tế",
        caption: "Mẫu cũ (bấm phóng to)",
        width: 560,
        height: 939,
      },
      {
        src: "/media/img/tao-mi-mau-moi-truoc.jpg",
        alt: "Tảo Micro Ingredients mẫu mới chụp thực tế",
        caption: "Mẫu mới (bấm phóng to)",
        width: 560,
        height: 876,
      },
    ],
    checks: [
      {
        id: "pack",
        title: "Bao bì khớp ảnh mẫu cũ hoặc mẫu mới",
        detail: "Túi zip đứng màu xanh đậm, chữ in sắc nét, không lem mực hay sai chính tả tên hãng Micro Ingredients.",
      },
      {
        id: "usda",
        title: "Dấu USDA Organic và đơn vị chứng nhận Organic Certifiers",
        detail: "Mặt trước có logo USDA Organic tròn xanh-trắng; mặt sau ghi rõ Certified Organic by Organic Certifiers.",
      },
      {
        id: "facts",
        title: "Bảng Supplement Facts khớp 6 viên × 120 lần dùng",
        detail: "Tổng 720 viên, hàm lượng 3.000 mg/khẩu phần (tỉ lệ 50% Spirulina + 50% Chlorella phá vách).",
      },
      {
        id: "lot",
        title: "Số lô LOT# và hạn dùng EXP in phun trực tiếp",
        detail: "Mực in phun ngay trên mép túi, không dùng giấy dán đè lên hạn sử dụng gốc.",
      },
      {
        id: "label",
        title: "Nhãn phụ tiếng Việt & viên nén xanh đậm mùi tảo tự nhiên",
        detail: "Có nhãn phụ đơn vị nhập khẩu (phân loại thực phẩm bổ sung). Viên nhỏ xanh thẫm, không phủ bóng hay mùi hắc lạ.",
      },
    ],
  },
  {
    key: "co-lua-mi",
    tabLabel: "Cỏ lúa mì non",
    fullName: "Bột Cỏ lúa mì non hữu cơ (454 g)",
    articleHref: "/bai-viet/co-lua-mi-non",
    articleLabel: "Xem bài cẩm nang cỏ lúa mì non",
    images: [
      {
        src: "/media/img/co-lua-mi-that.jpg",
        alt: "Ảnh thật gói bột cỏ lúa mì non hữu cơ",
        caption: "Ảnh thật mặt trước (bấm phóng to)",
        width: 355,
        height: 700,
      },
    ],
    checks: [
      {
        id: "pack",
        title: "Túi zip nguyên vẹn, miệng ép nhiệt chắc tay",
        detail: "Chữ in đều nét, không bong tróc lớp màng phủ; đường hàn nhiệt mép trên còn nguyên trước khi mở.",
      },
      {
        id: "usda",
        title: "Chứng nhận USDA Organic & Non-GMO",
        detail: "Có logo hữu cơ rõ nét và thông tin tổ chức chứng nhận hữu cơ hợp lệ ở mặt sau bao bì.",
      },
      {
        id: "facts",
        title: "Khối lượng 454 g (1 lb) và thành phần 100% lá cỏ lúa mì non",
        detail: "Bảng thành phần ngắn gọn, không thêm đường tinh luyện, phẩm màu hay hương liệu tổng hợp.",
      },
      {
        id: "lot",
        title: "Số lô và hạn dùng in phun rõ nét",
        detail: "Đọc rõ tháng/năm hết hạn in trực tiếp trên bề mặt túi, không có dấu tẩy xoá.",
      },
      {
        id: "texture",
        title: "Nhãn phụ tiếng Việt & bột xanh tươi mùi lá non",
        detail: "Bột mịn màu xanh diệp lục tự nhiên, khô tơi, không vón cục ẩm mốc hay ngả vàng xỉn.",
      },
    ],
  },
  {
    key: "organic-greens",
    tabLabel: "Organic Greens",
    fullName: "Purely Inspired Organic Greens (244 g hoặc 305 g)",
    articleHref: "/bai-viet/organic-greens#cac-phien-ban",
    articleLabel: "Xem bài các phiên bản hũ Organic Greens",
    images: [
      {
        src: "/media/img/organic-greens-that.jpg",
        alt: "Ảnh thật hũ Purely Inspired Organic Greens",
        caption: "Ảnh thật hũ Organic Greens (bấm phóng to)",
        width: 325,
        height: 505,
      },
    ],
    checks: [
      {
        id: "pack",
        title: "Hũ nhựa chắc chắn, màng co cổ nắp còn nguyên",
        detail: "Logo Purely Inspired sắc nét; có màng niêm phong cổ nắp và lớp seal giấy dưới nắp vặn.",
      },
      {
        id: "usda",
        title: "Logo USDA Organic & tổ chức chứng nhận CCOF",
        detail: "Mặt sau ghi rõ Certified Organic by CCOF cùng thông tin nhà sản xuất tại Bắc Mỹ.",
      },
      {
        id: "facts",
        title: "Khẩu phần 1 muỗng ~10 g khớp 24 lần (244 g) hoặc 30 lần (305 g)",
        detail: "Liệt kê đầy đủ nhóm 39 siêu thực phẩm, 18 vitamin-khoáng chất và lợi khuẩn sống.",
      },
      {
        id: "lot",
        title: "Số lô LOT và hạn dùng EXP in phun dưới đáy hoặc thân hũ",
        detail: "Chữ in phun rõ, sắc cạnh, không có dấu cạo sửa hoặc dán đè tem ngày mới.",
      },
      {
        id: "label",
        title: "Nhãn phụ tiếng Việt & bột thơm dịu dễ tan",
        detail: "Có đầy đủ nhãn phụ đơn vị nhập khẩu; bột bên trong khô ráo, kèm muỗng định lượng trong hũ.",
      },
    ],
  },
];

/** Công cụ Soi hàng thật 5 bước tương tác ngay trên trang chủ. */
export function AuthenticityChecker() {
  const [productKey, setProductKey] = useState<ProductKey>("tao");
  const [checkedMap, setCheckedMap] = useState<Record<ProductKey, Record<string, boolean>>>({
    tao: {},
    "co-lua-mi": {},
    "organic-greens": {},
  });
  const [viewerIdx, setViewerIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [tracked, setTracked] = useState<Record<string, boolean>>({});

  const product = useMemo(
    () => CHECK_PRODUCTS.find((p) => p.key === productKey) ?? CHECK_PRODUCTS[0]!,
    [productKey],
  );
  const checked = checkedMap[productKey];
  const matchedCount = product.checks.filter((c) => checked[c.id]).length;
  const totalCount = product.checks.length;
  const pct = Math.round((matchedCount / totalCount) * 100);

  const toggle = (id: string) => {
    setCheckedMap((prev) => {
      const cur = prev[productKey];
      const nextProd = { ...cur, [id]: !cur[id] };
      const nextCount = product.checks.filter((c) => nextProd[c.id]).length;
      if (nextCount === totalCount && !tracked[productKey]) {
        track("authenticity_check", productKey);
        setTracked((t) => ({ ...t, [productKey]: true }));
      }
      return { ...prev, [productKey]: nextProd };
    });
  };

  const resetCurrent = () => {
    setCheckedMap((prev) => ({ ...prev, [productKey]: {} }));
  };

  const copyReport = async () => {
    const missing = product.checks.filter((c) => !checked[c.id]).map((c) => `- Chưa chắc: ${c.title}`);
    const lines = [
      `KẾT QUẢ ĐỐI CHIẾU HÀNG THẬT — ${product.fullName}`,
      `Khớp: ${matchedCount}/${totalCount} tiêu chí`,
      ...(missing.length
        ? ["Điểm cần tư vấn viên kiểm tra thêm:", ...missing]
        : ["Tất cả 5 tiêu chí bao bì, chứng nhận hữu cơ, định lượng, LOT/EXP và nhãn phụ đều khớp."]),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      track("authenticity_check", `${productKey}-copy`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* trình duyệt không cho ghi clipboard */
    }
  };

  const verdict =
    matchedCount === 0
      ? {
          tone: "border-black/10 bg-paper text-ink",
          title: "Đánh dấu từng bước khi cầm sản phẩm trên tay",
          desc: "Chạm vào ảnh để phóng to đối chiếu trực tiếp từng chi tiết in ấn, dấu hữu cơ và số lô.",
        }
      : matchedCount < totalCount
        ? {
            tone: "border-[#d9822b]/35 bg-[#fff8ee] text-[#7c430d]",
            title: `Đã khớp ${matchedCount}/${totalCount} tiêu chí — cần xem kỹ điểm còn lại`,
            desc: "Nếu thiếu nhãn phụ tiếng Việt hoặc hạn dùng có dấu dán đè, hãy chụp 2 mặt sản phẩm gửi tư vấn viên kiểm tra trước khi mở nắp.",
          }
        : {
            tone: "border-leaf/40 bg-panel text-deep",
            title: `Khớp đủ ${totalCount}/${totalCount} dấu hiệu đối chiếu`,
            desc: "Bao bì, tổ chức chứng nhận và định lượng trùng khớp với mẫu thật Duy Vo chụp. Nhớ đậy kín miệng túi/hũ nơi khô thoáng sau mỗi lần dùng.",
          };

  return (
    <section id="soi-hang-that" className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-leaf">Đối chiếu thực tế · 30 giây</p>
          <h2 className="mt-1 text-2xl font-extrabold text-deep">Soi hàng thật 5 bước theo từng sản phẩm</h2>
          <p className="mt-1 text-soft">Hãng cập nhật mẫu bao bì định kỳ. Chọn đúng sản phẩm bạn đang cầm để tự tích kiểm từng dấu hiệu.</p>
        </div>
        <div className="inline-flex flex-wrap rounded-2xl border border-black/10 bg-white p-1" role="tablist" aria-label="Chọn sản phẩm cần kiểm tra">
          {CHECK_PRODUCTS.map((p) => (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={productKey === p.key}
              onClick={() => {
                setProductKey(p.key);
                setViewerIdx(null);
              }}
              className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                productKey === p.key ? "bg-deep text-white" : "text-soft hover:text-deep"
              }`}
            >
              {p.tabLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[1fr_1.25fr] md:items-start">
        <div className="space-y-3 rounded-3xl border border-black/10 bg-white p-4">
          <div className={product.images.length > 1 ? "grid grid-cols-2 gap-2.5" : "mx-auto max-w-[300px]"}>
            {product.images.map((img, i) => (
              <figure key={img.src}>
                <button
                  type="button"
                  onClick={() => setViewerIdx(i)}
                  className="group relative block w-full overflow-hidden rounded-2xl text-left focus-visible:outline-none"
                  aria-label={`Phóng to ${img.alt}`}
                >
                  <Wm block>
                    <img
                      src={img.src}
                      alt={img.alt}
                      width={img.width}
                      height={img.height}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[3/4] w-full rounded-2xl object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                  </Wm>
                </button>
                <figcaption className="mt-1.5 text-center text-xs text-soft">{img.caption}</figcaption>
              </figure>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 text-sm">
            <span className="font-semibold text-deep">{product.fullName}</span>
            <Link to={product.articleHref} className="font-bold text-leaf underline">
              {product.articleLabel} →
            </Link>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold text-deep tabular-nums">
              Tiến độ đối chiếu: {matchedCount}/{totalCount} tiêu chí
            </span>
            {matchedCount > 0 && (
              <button type="button" onClick={resetCurrent} className="text-xs font-semibold text-soft underline hover:text-deep">
                Đặt lại
              </button>
            )}
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-leaf transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>

          <ol className="space-y-2.5">
            {product.checks.map((c, i) => {
              const ok = Boolean(checked[c.id]);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => toggle(c.id)}
                    aria-pressed={ok}
                    className={`flex w-full gap-3 rounded-2xl border p-4 text-left transition ${
                      ok
                        ? "border-leaf/50 bg-panel/70"
                        : "border-black/10 bg-white hover:border-leaf/40"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold transition ${
                        ok ? "bg-leaf text-white" : "bg-sun text-deep"
                      }`}
                    >
                      {ok ? "✓" : i + 1}
                    </span>
                    <span className="min-w-0">
                      <b className="block text-deep">{c.title}</b>
                      <span className="mt-0.5 block text-sm text-soft">{c.detail}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className={`rounded-2xl border p-4 ${verdict.tone}`}>
            <b className="block text-sm">{verdict.title}</b>
            <p className="mt-1 text-sm opacity-90">{verdict.desc}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={copyReport}
                className="whitespace-nowrap rounded-xl bg-deep px-3.5 py-2 text-xs font-bold text-white transition hover:bg-leaf"
              >
                {copied ? "Đã chép kết quả ✓" : "Chép kết quả gửi tư vấn viên"}
              </button>
              <Link to="/bai-viet/spirulina-chlorella#hai-mau-bao-bi" className="text-xs font-bold text-leaf underline">
                Xem đầy đủ hai mẫu bao bì tảo
              </Link>
              <Link to="/bai-viet/organic-greens#cac-phien-ban" className="text-xs font-bold text-leaf underline">
                Các phiên bản Organic Greens
              </Link>
            </div>
          </div>
        </div>
      </div>

      {viewerIdx !== null && (
        <ImageViewer
          images={product.images}
          index={viewerIdx}
          onIndex={setViewerIdx}
          onClose={() => setViewerIdx(null)}
        />
      )}
    </section>
  );
}
