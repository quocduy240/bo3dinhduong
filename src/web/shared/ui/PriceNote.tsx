// src/web/shared/ui/PriceNote.tsx
import { ConsultButton } from "./ConsultButton";

/** Giá thay đổi theo từng đợt nhập khẩu: mời hỏi giá trực tiếp, nhấn mạnh hàng đúng gốc, đúng chất lượng. */
export function PriceNote() {
  return (
    <section className="rounded-3xl border border-leaf/30 bg-panel p-5 md:flex md:items-center md:justify-between md:gap-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-leaf">Giá theo từng đợt hàng về</p>
        <p className="mt-1 text-xl font-extrabold text-deep">Đúng hàng, đúng chất lượng quan trọng hơn giá rẻ</p>
        <p className="mt-2 text-soft">Bộ 3 là hàng nhập khẩu từ Mỹ nên giá thay đổi theo từng đợt hàng về. Thực Dưỡng Phúc Thọ báo giá trực tiếp, kèm tư vấn cách dùng hợp thể trạng.</p>
        <p className="mt-2 text-soft">Sức khoẻ quý hơn vàng: hãy chọn hàng đúng gốc, còn hạn dùng, có nhãn phụ tiếng Việt, thay vì hàng trôi nổi giá rẻ.</p>
      </div>
      <ConsultButton medium="home-gia" intent="bao-gia" label="Hỏi giá hôm nay" className="mt-4 w-full shrink-0 md:mt-0 md:w-auto" />
    </section>
  );
}
