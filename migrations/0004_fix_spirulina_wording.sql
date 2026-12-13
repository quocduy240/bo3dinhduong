-- Sửa diễn đạt cho nhất quán trong bài spirulina-chlorella (13/12/2026):
-- 1) Pinto-Leite 2025 là phân tích gộp (không phải "tổng quan").
-- 2) Hiệu ứng huyết áp tâm trương -0,42 (SMD) nằm giữa "nhỏ" (0,2) và "trung bình" (0,5).
-- 3) Ghi rõ 9 thử nghiệm là về spirulina, 12 thử nghiệm là về chlorella.
UPDATE articles SET
  content_html = REPLACE(REPLACE(REPLACE(content_html,
    'tổng quan năm 2025 của Pinto-Leite',
    'phân tích gộp năm 2025 của Pinto-Leite'),
    'cho thấy tác động nhỏ lên huyết áp tâm trương và mỡ máu',
    'cho thấy tác động từ nhỏ đến trung bình lên huyết áp tâm trương (hiệu ứng chuẩn hoá -0,42, có ý nghĩa thống kê) và một số chỉ số mỡ máu'),
    'về huyết áp và mỡ máu ở 12 thử nghiệm',
    'về huyết áp và mỡ máu ở 12 thử nghiệm về chlorella'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'spirulina-chlorella';
