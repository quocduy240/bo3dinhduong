// src/web/shared/ui/TrustStrip.tsx
import { Link } from "react-router";

/** Dải lòng tin: mỗi ô là một điều người đọc tự kiểm tra được, bấm vào là thấy bằng chứng. */
const items = [
  ["USDA Organic", "có tên tổ chức chứng nhận", "/bai-viet/spirulina-chlorella#nhan-that"],
  ["Số lô, hạn dùng", "in trực tiếp trên bao bì", "/bai-viet/huong-dan-dung-bo-3#bao-quan"],
  ["Nhãn phụ tiếng Việt", "ghi đơn vị nhập khẩu", "/bai-viet/spirulina-chlorella#hai-mau-bao-bi"],
  ["Nguồn rõ ràng", "dẫn về tài liệu gốc", "/thu-vien-tai-lieu"],
] as const;

export function TrustStrip() {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([t, d, to]) => (
        <li key={t}>
          <Link to={to} className="block h-full rounded-2xl bg-white/90 p-3 text-center shadow-sm transition hover:shadow-md">
            <b className="block text-deep">{t}</b><span className="text-xs text-soft">{d}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
