const items = [
  ["USDA Organic", "chứng nhận hữu cơ Mỹ"],
  ["cGMP", "quy trình sản xuất FDA"],
  ["Nguồn rõ ràng", "nhập khẩu chính ngạch"],
  ["Trích dẫn khoa học", "dẫn về tài liệu gốc"],
] as const;

/** Dải lòng tin: 4 tín hiệu chất lượng người đọc cần thấy trong 3 giây đầu. */
export function TrustStrip() {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([t, d]) => (
        <li key={t} className="rounded-2xl bg-white/90 p-3 text-center shadow-sm">
          <b className="block text-deep">{t}</b><span className="text-xs text-soft">{d}</span>
        </li>
      ))}
    </ul>
  );
}
