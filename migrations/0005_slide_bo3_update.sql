-- Cập nhật nội dung từ slide giới thiệu bộ 3 của Thực Dưỡng Phúc Thọ (13/12/2026):
-- tảo Micro Ingredients là lựa chọn ưu tiên, thêm NOW Organic Spirulina là lựa chọn thứ hai, ảnh nhãn thật, cách pha và lịch dùng.
-- Diễn đạt theo quy định thực phẩm bổ sung: không 'thay bữa ăn', không gắn giờ uống với tăng/giảm cân.
UPDATE articles SET content_html = REPLACE(REPLACE(REPLACE(REPLACE(content_html,
    '<p style="font-size:14.5px;color:var(--soft)">Ảnh chụp thực tế sản phẩm Duy Vo đang dùng. Mỗi lô hàng nhập khẩu chính ngạch còn có nhãn phụ tiếng Việt ghi tên, địa chỉ đơn vị nhập khẩu; hãy kiểm tra thêm số lô và hạn dùng in trên bao bì.</p>',
    '<p style="font-size:14.5px;color:var(--soft)">Ảnh chụp thực tế sản phẩm Duy Vo đang dùng. Mỗi lô hàng nhập khẩu chính ngạch còn có nhãn phụ tiếng Việt ghi tên, địa chỉ đơn vị nhập khẩu; hãy kiểm tra thêm số lô và hạn dùng in trên bao bì.</p>
  <div class="sum"><b>Bao bì mới.</b> Micro Ingredients đang chuyển Spirulina Chlorella sang mẫu túi mới in dòng "Upgraded Package with Higher Quality". Trong giai đoạn chuyển đổi, trên thị trường có thể có cả mẫu cũ và mẫu mới. Cả hai đều phải có đủ các điểm 1 đến 5 ở trên; khi nhận hàng, đối chiếu thêm nhãn phụ tiếng Việt, số lô và hạn dùng.</div>'),
    '<h2 id="cach-dung">Liều dùng và cách dùng</h2>',
    '<h2 id="lua-chon-2">Lựa chọn thứ hai: NOW Organic Spirulina 500 mg</h2>
  <p>Lựa chọn Duy Vo ưu tiên trong bộ 3 vẫn là <strong>Micro Ingredients Spirulina Chlorella</strong>, vì một viên có cả hai loại tảo và chlorella đã được phá vách. Với người chỉ muốn <strong>spirulina đơn thuần</strong>, Thực Dưỡng Phúc Thọ có thêm chai NOW Certified Organic Spirulina 500 mg. Đây là thương hiệu gia đình của Mỹ, hoạt động từ năm 1968.</p>
  <figure><img src="/media/img/bo3-thuc-te-now.jpg" alt="Ảnh thật bộ 3 phiên bản dùng NOW Organic Spirulina 500 mg, cùng bột cỏ lúa mì Micro Ingredients 454 g và hũ Organic Greens New Look 244 g" width="720" height="960" loading="lazy" decoding="async" style="max-width:420px;width:100%;height:auto;border-radius:16px"><figcaption>Bộ 3 phiên bản dùng NOW Organic Spirulina, ảnh chụp thực tế. Cỏ lúa mì và Organic Greens (mẫu "New Look" 244 g) giữ nguyên.</figcaption></figure>
  <div class="anat"><div class="ph"><img src="/media/img/now-spirulina-nhan.jpg" alt="Nhãn Supplement Facts chai NOW Certified Organic Spirulina: 6 viên là 3 g spirulina hữu cơ, 83 lần dùng, chứng nhận hữu cơ QAI, Non-GMO Project Verified" width="600" height="840" loading="lazy" decoding="async"><b style="left:8%;top:37%">1</b><b style="left:8%;top:58%">2</b><b style="left:8%;top:68%">3</b><b style="left:11%;top:93%">4</b><b style="left:94%;top:79%">5</b></div><ol><li><strong>Serving Size 6 Tablets, Servings 83</strong>6 viên 500 mg là 3 g mỗi ngày, cùng mức với Micro Ingredients. Chai 500 viên dùng được khoảng 83 ngày.</li><li><strong>Organic Spirulina 3 g (Arthrospira platensis), Whole Plant</strong>Chỉ có spirulina nguyên cây, đúng tên khoa học. Mỗi lần dùng có 10 kcal và 2 g đạm.</li><li><strong>Other ingredients: None</strong>Không tá dược, không chất độn, viên ép từ 100% tảo.</li><li><strong>Non-GMO Project Verified</strong>Dấu xác minh không biến đổi gen của tổ chức độc lập Non-GMO Project.</li><li><strong>Certified Organic by QAI, Quality Tested &amp; Packaged by NOW Foods</strong>QAI là tổ chức chứng nhận hữu cơ được Bộ Nông nghiệp Mỹ uỷ quyền. NOW tự kiểm nghiệm và đóng gói tại Bloomingdale, Illinois.</li></ol></div>
  <div class="tbl"><table>
    <thead><tr><th></th><th>Micro Ingredients Spirulina Chlorella (ưu tiên)</th><th>NOW Organic Spirulina 500 mg</th></tr></thead>
    <tbody>
      <tr><td>Thành phần</td><td>50% spirulina, 50% chlorella phá vách</td><td>100% spirulina</td></tr>
      <tr><td>Một lần dùng</td><td>6 viên = 3 g</td><td>6 viên = 3 g</td></tr>
      <tr><td>Quy cách</td><td>720 viên, khoảng 120 ngày</td><td>500 viên, khoảng 83 ngày</td></tr>
      <tr><td>Chứng nhận trên nhãn</td><td>USDA Organic, GMO free, filler free</td><td>USDA Organic (QAI), Non-GMO Project Verified</td></tr>
      <tr><td>Điểm mạnh</td><td>Đủ hai nhóm dưỡng chất: đạm và phycocyanin từ spirulina; diệp lục, vitamin B12 từ chlorella</td><td>Công thức một thành phần, phù hợp người chỉ muốn spirulina</td></tr>
    </tbody>
  </table></div>
  <p>Hai sản phẩm đều đạt tiêu chuẩn chất lượng Mỹ. Khác biệt nằm ở công thức. Bà con nên hỏi tư vấn để chọn loại hợp với thể trạng và thói quen ăn uống của mình.</p>
  <h2 id="cach-dung">Liều dùng và cách dùng</h2>'),
    '<li>Tuần đầu bắt đầu 2 đến 3 viên, tăng dần để hệ tiêu hoá làm quen.</li>',
    '<li>5 ngày đầu: 2 viên mỗi ngày để hệ tiêu hoá làm quen. Sau đó: 6 viên mỗi ngày, chia 3 lần (theo hướng dẫn của Thực Dưỡng Phúc Thọ).</li>'),
    '<li>Uống cùng bữa ăn, nhiều nước; có thể chia sáng và chiều.</li>',
    '<li>Mỗi lần uống với nhiều nước ấm, khoảng 200 ml. Uống gần bữa ăn để dạ dày dễ chịu hơn.</li>'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'spirulina-chlorella';
UPDATE articles SET content_html = REPLACE(REPLACE(content_html,
    '<p style="font-size:14.5px;color:var(--soft)">Ảnh chụp thực tế sản phẩm Duy Vo đang dùng. Mỗi lô hàng nhập khẩu chính ngạch còn có nhãn phụ tiếng Việt ghi tên, địa chỉ đơn vị nhập khẩu; hãy kiểm tra thêm số lô và hạn dùng in trên bao bì.</p>',
    '<p style="font-size:14.5px;color:var(--soft)">Ảnh chụp thực tế sản phẩm Duy Vo đang dùng. Mỗi lô hàng nhập khẩu chính ngạch còn có nhãn phụ tiếng Việt ghi tên, địa chỉ đơn vị nhập khẩu; hãy kiểm tra thêm số lô và hạn dùng in trên bao bì.</p>
  <figure><img src="/media/img/organic-greens-mat-sau-that.jpg" alt="Ảnh thật mặt sau hũ Organic Greens: bảng Supplement Facts đầy đủ, dấu Made in USA, chủng lợi khuẩn LactoSpore, hướng dẫn pha 1 muỗng với 240 ml nước" width="600" height="878" loading="lazy" decoding="async" style="max-width:420px;width:100%;height:auto;border-radius:16px"><figcaption>Mặt sau hũ Organic Greens Duy Vo cầm trên tay: bảng Supplement Facts liệt kê từng nhóm (Superfood Plus Blend, Organic Fruit &amp; Veggie Blend, Prebiotic &amp; Probiotic Blend), logo LactoSpore của chủng <i>B. coagulans</i> MTCC 5856 và dấu Made in USA. Hũ trong ảnh là mẫu trước 242 g; mẫu "New Look" hiện tại 244 g.</figcaption></figure>'),
    '<div><b>Pha nhanh</b>1 muỗng với 240 ml nước, lắc trong bình có nắp vì bột dễ lắng.</div>',
    '<div><b>Pha nhanh</b>1 muỗng với 240 ml nước, lắc trong bình có nắp vì bột dễ lắng.</div>
    <div><b>Pha cùng cỏ lúa mì</b>1 muỗng Greens (có sẵn trong hộp) và 2 muỗng cà phê bột cỏ lúa mì với khoảng 350 ml nước ấm. Dùng vào bữa sáng, hoặc khoảng 60 phút sau bữa chính. Đây là phần bổ sung, không thay bữa ăn.</div>'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'organic-greens';
UPDATE articles SET content_html = REPLACE(content_html,
    '<div><b>Yến mạch, sữa chua</b>',
    '<div><b>Pha cùng Organic Greens</b>2 muỗng cà phê bột cỏ lúa mì và 1 muỗng Greens với khoảng 350 ml nước ấm (hướng dẫn của Thực Dưỡng Phúc Thọ). Dùng vào bữa sáng hoặc khoảng 60 phút sau bữa chính.</div>
    <div><b>Yến mạch, sữa chua</b>'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'co-lua-mi-non';
UPDATE articles SET content_html = REPLACE(REPLACE(content_html,
    'Pha 1 muỗng Greens và 1 muỗng cỏ lúa mì với 300 ml nước cam hoặc nước ấm có chanh.',
    'Pha 1 muỗng Greens và 2 muỗng cà phê bột cỏ lúa mì với khoảng 350 ml nước ấm.'),
    '6 viên tảo uống cùng bữa sáng (ví dụ cháo gạo lứt, xôi đậu, bánh mì nguyên cám). Tảo đi cùng thức ăn giúp dạ dày dễ chịu hơn.',
    'Tảo: 5 ngày đầu 2 viên mỗi ngày; sau đó 6 viên mỗi ngày chia 3 lần sáng, trưa, chiều, mỗi lần với khoảng 200 ml nước ấm. Bữa sáng nên đủ chất (ví dụ cháo gạo lứt, xôi đậu, bánh mì nguyên cám).'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'vi-sao-la-bo-3';
