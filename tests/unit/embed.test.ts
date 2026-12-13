import { describe, expect, it } from "vitest";
import {
  EMBED_COMPLIANCE_LABEL,
  EMBED_COMPLIANCE_NOTE,
  EMBED_PRODUCTS,
  getEmbedProduct,
  type EmbedProductKey,
} from "../../src/shared/embedProducts";
import { buildEmbedScript } from "../../src/worker/modules/embed/http/routes";
import { checkCompliance } from "../../src/worker/modules/updates/domain/compliance";

describe("embedProducts", () => {
  const keys: EmbedProductKey[] = ["tao", "co-lua-mi", "greens"];

  it("trả về đủ 3 sản phẩm tao | co-lua-mi | greens kèm ảnh thật, 3 điểm nổi bật và bài trụ cột", () => {
    expect(Object.keys(EMBED_PRODUCTS).sort()).toEqual([...keys].sort());
    expect(getEmbedProduct("tao")?.pillarSlug).toBe("spirulina-chlorella");
    expect(getEmbedProduct("co-lua-mi")?.pillarSlug).toBe("co-lua-mi-non");
    expect(getEmbedProduct("greens")?.pillarSlug).toBe("organic-greens");

    for (const k of keys) {
      const p = getEmbedProduct(k);
      expect(p).not.toBeNull();
      expect(p!.imageUrl.startsWith("/media/img/")).toBe(true);
      expect(p!.highlights).toHaveLength(3);
      for (const h of p!.highlights) {
        expect(h.length).toBeGreaterThan(15);
        expect(checkCompliance(h).ok).toBe(true);
      }
    }
  });

  it("từ chối key không hợp lệ hoặc thuộc tính prototype", () => {
    expect(getEmbedProduct(undefined)).toBeNull();
    expect(getEmbedProduct("")).toBeNull();
    expect(getEmbedProduct("khong-ton-tai")).toBeNull();
    expect(getEmbedProduct("toString")).toBeNull();
  });

  it("khối tuân thủ có đầy đủ nhãn Thực phẩm bổ sung và câu khuyến cáo bắt buộc", () => {
    expect(EMBED_COMPLIANCE_LABEL).toBe("Thực phẩm bổ sung");
    expect(EMBED_COMPLIANCE_NOTE).toContain(
      "Sản phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.",
    );
  });
});

describe("buildEmbedScript", () => {
  it("sinh embed.js hỗ trợ san-pham/*, xác thực origin và chiều cao bo3:height, tránh thanh cuộn kép", () => {
    const js = buildEmbedScript("https://bo3dinhduong.duyvo.win");
    expect(js).toContain('"https://bo3dinhduong.duyvo.win"');
    expect(js).toContain("bo3:height");
    expect(js).toContain("e.origin!==O");
    expect(js).toContain("san-pham/");
    expect(js).toContain("scrolling");
    expect(js).toContain("minHeight='0'");
  });
});
