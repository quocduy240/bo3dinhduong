import { useParams } from "react-router";
import {
  EMBED_COMPLIANCE_LABEL,
  EMBED_COMPLIANCE_NOTE,
  getEmbedProduct,
} from "@shared/embedProducts";
import { useEmbedHeight } from "../../shared/hooks/useEmbedHeight";

/**
 * Thẻ sản phẩm gọn để nhúng vào trang cửa hàng Haravan:
 * ảnh thật, 3 điểm nổi bật, liên kết "Đọc cẩm nang" mở tab mới và khối tuân thủ.
 */
export function EmbedProduct() {
  const { key } = useParams();
  const notifyHeight = useEmbedHeight();
  const product = getEmbedProduct(key);

  if (!product) {
    return (
      <div className="p-3">
        <div className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-soft">
          Không tìm thấy thẻ sản phẩm phù hợp.{" "}
          <a
            href="/kien-thuc"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-leaf underline"
          >
            Xem bản đồ kiến thức
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2 sm:p-3">
      <article className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-black/10 bg-white shadow-sm sm:grid sm:grid-cols-[210px_1fr]">
        <div className="relative bg-panel">
          <img
            src={product.imageUrl}
            alt={product.imageAlt}
            loading="eager"
            decoding="async"
            onLoad={notifyHeight}
            className="aspect-[4/3] h-full w-full object-cover sm:aspect-auto"
          />
          <span className="absolute left-3 top-3 rounded-full bg-deep/90 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            {product.badge}
          </span>
        </div>

        <div className="flex flex-col justify-between p-4 sm:p-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-leaf">
              Bộ 3 dinh dưỡng xanh · Kiến thức sản phẩm
            </p>
            <h1 className="mt-1 text-xl font-extrabold leading-snug text-deep">
              {product.name}
            </h1>
            <p className="mt-0.5 text-xs text-soft">{product.subtitle}</p>

            <ul className="mt-3 space-y-2 text-[14px] leading-snug text-ink">
              {product.highlights.map((point) => (
                <li key={point} className="flex items-start gap-2">
                  <svg
                    aria-hidden
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="mt-0.5 shrink-0 text-leaf"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 space-y-3">
            <a
              href={`/bai-viet/${product.pillarSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-deep px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 active:scale-[.99] sm:w-auto"
            >
              <span>Đọc cẩm nang</span>
              <span aria-hidden>↗</span>
            </a>

            <div className="rounded-2xl bg-panel px-3.5 py-2.5 text-[11px] leading-relaxed text-soft">
              <strong className="font-bold text-deep">{EMBED_COMPLIANCE_LABEL}.</strong>{" "}
              {EMBED_COMPLIANCE_NOTE}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
