# Nâng cấp Giai đoạn 0 và 1 (14/12/2026)

Đã chạy thử trước khi đẩy lên: `npm run typecheck` sạch, `npm test` 50/50 đạt, `vite build` thành công, migration 0009 và 0010 chạy được trên D1 cục bộ.

## Quyết định đã chốt

- Tên hiển thị: **Chăm sóc sức khoẻ chủ động**. Giữ tên miền bo3dinhduong.duyvo.win.
- Minh bạch: "Duy Vo là khách hàng thân thiết của Thực Dưỡng Phúc Thọ."
- Biên soạn: Duy Vo tổng hợp và nghiên cứu chuyên sâu từ các chuyên gia và tài liệu đáng tin cậy. Không ghi người thẩm định.
- Tư vấn: Zalo cá nhân 0767.518.592 (Ms Trân), 0858.816.070 (Ms Dung).
- Giá: không niêm yết. Giá thay đổi theo từng đợt nhập khẩu; khách hỏi giá trực tiếp. Thông điệp: đúng hàng, đúng chất lượng quan trọng hơn giá rẻ.

## Đã thay đổi

| Hạng mục | Tệp |
| --- | --- |
| Tên thương hiệu và câu minh bạch dùng chung | `src/shared/brand.ts` (mới); `useSeo.ts`, `Layout.tsx`, `prerender.ts`, `manifest.webmanifest`, `AdminPage.tsx` |
| Bỏ khẩu hiệu "Thức ăn là liều thuốc tốt nhất" | `HomePage.tsx` |
| Hộp tác giả, trang Cách biên soạn, chân trang | `AuthorBox.tsx`, `EditorialPage.tsx`, `Layout.tsx` |
| Dải lòng tin: 4 ô bấm được, dẫn tới bằng chứng | `TrustStrip.tsx` |
| Tư vấn theo 5 nhu cầu, chép sẵn câu hỏi, mở Zalo | `src/shared/consult.ts`, `ConsultSheet.tsx` (mới); `ConsultButton.tsx` |
| Bài vấn đề sức khoẻ chỉ mời "Xin thực đơn thực dưỡng" | `ArticlePage.tsx`, `consult.ts` (`intentsFor`) |
| Nút nổi trên điện thoại thu gọn, ẩn khi cuộn xuống | `useScrollDirection.ts` (mới), `Layout.tsx` |
| Khối "Giá theo từng đợt hàng về" + nút "Hỏi giá hôm nay" | `PriceNote.tsx` (mới), `HomePage.tsx` |
| Đo lường: `consult_intent`, `copy_question`, `zalo_open` | `client.ts`, `analytics/routes.ts` |
| 11 tài liệu trỏ thẳng tới PubMed thay vì trang tìm kiếm | `migrations/0009_ref_links.sql`, `migrations/0010_ref_links_2.sql` |
| Kiểm thử | `tests/unit/consult.test.ts` (6 ca) |

## Kiểm tra sau khi Workers Builds chạy xong

1. Tab trình duyệt ghi "Chăm sóc sức khoẻ chủ động".
2. Trên điện thoại, bấm "Hỏi tư vấn qua Zalo", chọn một nhu cầu, rồi bấm Zalo Ms Trân. Zalo phải mở đúng khung chat; dán vào sẽ ra câu hỏi đã chép.
3. Bấm "Hỏi giá hôm nay" trên trang chủ: bảng mở thẳng mục hỏi giá.
4. Mở /thu-vien-tai-lieu và bấm Serban 2016, Marwaha 2004, Aune 2017: mỗi liên kết mở thẳng trang bài báo.
5. Cloudflare → Analytics Engine có sự kiện `consult_intent`, `zalo_open`.

## Còn lại

- Hai tài liệu chưa xác minh được PMID, vẫn trỏ tới trang tìm kiếm PubMed: Fallah 2018 (Clin Nutr 37(6):1892–1901) và Shyam 2007.
- Giai đoạn 2: chuyên đề Chăm sóc sức khoẻ chủ động (21 bài). Giai đoạn 3: tự đánh giá 2 phút, hành trình 21 ngày.
