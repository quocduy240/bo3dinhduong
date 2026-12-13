export type EmbedProductKey = "tao" | "co-lua-mi" | "greens";

export interface EmbedProduct {
  key: EmbedProductKey;
  name: string;
  subtitle: string;
  badge: string;
  pillarSlug: string;
  imageUrl: string;
  imageAlt: string;
  highlights: [string, string, string];
}

export const EMBED_COMPLIANCE_LABEL = "Thực phẩm bổ sung";
export const EMBED_COMPLIANCE_NOTE =
  "Thông tin sản phẩm theo hồ sơ công bố của đơn vị nhập khẩu. Sản phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.";

export const EMBED_PRODUCTS: Record<EmbedProductKey, EmbedProduct> = {
  tao: {
    key: "tao",
    name: "Tảo Spirulina & Chlorella hữu cơ",
    subtitle: "Micro Ingredients · 720 viên (120 lần dùng)",
    badge: "Đạm thực vật & diệp lục",
    pillarSlug: "spirulina-chlorella",
    imageUrl: "/media/img/tao-spirulina-chlorella-that.jpg",
    imageAlt: "Ảnh thật túi Micro Ingredients Organic Spirulina Chlorella 720 viên",
    highlights: [
      "Tỷ lệ 50/50 Spirulina và Chlorella phá vách tế bào (broken cell wall) dễ hấp thu.",
      "Chứng nhận USDA Organic, không biến đổi gen (GMO free), không chất độn (filler free).",
      "Bổ sung đạm thực vật, diệp lục, sắt và sắc tố phycocyanin từ hai loài vi tảo.",
    ],
  },
  "co-lua-mi": {
    key: "co-lua-mi",
    name: "Bột cỏ lúa mì non hữu cơ",
    subtitle: "Micro Ingredients · 454 g (151 lần dùng)",
    badge: "Chất xơ lá xanh & kali",
    pillarSlug: "co-lua-mi-non",
    imageUrl: "/media/img/co-lua-mi-that.jpg",
    imageAlt: "Ảnh thật túi Micro Ingredients Organic Wheat Grass Powder 454 g",
    highlights: [
      "Bột lá lúa mì non nguyên lá hữu cơ, thu hoạch trước khi tạo hạt (không chứa gluten).",
      "Chứng nhận USDA Organic, không biến đổi gen, không thêm đường hay phụ gia.",
      "Mỗi muỗng 3 g cung cấp 10 kcal, 1 g chất xơ thực vật cùng diệp lục và khoáng chất tự nhiên.",
    ],
  },
  greens: {
    key: "greens",
    name: "Purely Inspired Organic Greens",
    subtitle: "244 g · 24 lần dùng (~10 g mỗi muỗng)",
    badge: "39 thực vật & lợi khuẩn",
    pillarSlug: "organic-greens",
    imageUrl: "/media/img/organic-greens-that.jpg",
    imageAlt: "Ảnh thật hũ Purely Inspired Organic Greens 244 g",
    highlights: [
      "Kết hợp 39 loại rau, quả, mầm và siêu thực phẩm hữu cơ trong một muỗng pha tiện lợi.",
      "Bổ sung 18 vitamin, khoáng chất cùng lợi khuẩn sống Bacillus coagulans MTCC 5856.",
      "Chứng nhận USDA Organic (CCOF); lưu ý thành phần có mè (vừng) cho người dị ứng.",
    ],
  },
};

export function getEmbedProduct(key: string | undefined): EmbedProduct | null {
  if (!key) return null;
  return Object.prototype.hasOwnProperty.call(EMBED_PRODUCTS, key)
    ? EMBED_PRODUCTS[key as EmbedProductKey]
    : null;
}
