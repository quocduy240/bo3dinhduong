-- Bổ sung so sánh các mẫu bao bì mới/cũ từ ảnh thật Duy Vo chụp (13/12/2026):
-- tảo Micro Ingredients mẫu cũ và mẫu mới; Organic Greens 242 g, 244 g, 305 g.
UPDATE articles SET content_html = REPLACE(REPLACE(content_html,
    '<div class="sum"><b>Bao bì mới.</b> Micro Ingredients đang chuyển Spirulina Chlorella sang mẫu túi mới in dòng "Upgraded Package with Higher Quality". Trong giai đoạn chuyển đổi, trên thị trường có thể có cả mẫu cũ và mẫu mới. Cả hai đều phải có đủ các điểm 1 đến 5 ở trên; khi nhận hàng, đối chiếu thêm nhãn phụ tiếng Việt, số lô và hạn dùng.</div>',
    '<h3 id="hai-mau-bao-bi">Hai mẫu bao bì đang lưu hành</h3>
  <p>Micro Ingredients vừa đổi bao bì Spirulina Chlorella. Hiện bà con có thể gặp cả <strong>mẫu cũ</strong> (túi trắng, chữ xanh, như ảnh phía trên) và <strong>mẫu mới</strong> (logo chữ "mi" xanh đậm, khối màu xanh lá). Dưới đây là ảnh thật cả hai mẫu, mặt trước và mặt sau, do Duy Vo chụp.</p>
  <figure><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:18px 0"><img src="/media/img/tao-mi-mau-cu-truoc.jpg" alt="Mẫu cũ, mặt trước: túi trắng Micro Ingredients organic spirulina chlorella, broken cell wall, 720 viên" width="560" height="939" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;margin:0"><img src="/media/img/tao-mi-mau-moi-truoc.jpg" alt="Mẫu mới, mặt trước: logo mi xanh đậm, Organic Spirulina Chlorella, Clean Ingredients Only, 50/50 MIX, số lô và hạn dùng in phun" width="560" height="876" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;margin:0"><img src="/media/img/tao-mi-mau-cu-sau.jpg" alt="Mẫu cũ, mặt sau: bảng Supplement Facts liệt kê vitamin, khoáng chất, diệp lục 55 mg, số lô và hạn dùng" width="800" height="1306" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;margin:0"><img src="/media/img/tao-mi-mau-moi-sau.jpg" alt="Mẫu mới, mặt sau: dấu cGMP, Non-GMO, Third Party Lab Tested, bảng Supplement Facts 6 viên 3 g" width="800" height="1293" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;margin:0"></div><figcaption>Bên trái: mẫu cũ. Bên phải: mẫu mới. Hàng trên là mặt trước, hàng dưới là mặt sau. Ảnh chụp thực tế, bấm vào ảnh để xem rõ nhãn.</figcaption></figure>
  <div class="tbl"><table>
    <thead><tr><th>Điểm đối chiếu</th><th>Mẫu cũ</th><th>Mẫu mới</th></tr></thead>
    <tbody>
      <tr><td>Mặt trước</td><td>"broken cell wall, rich in chlorophyll", GMO free, filler free, 720 Tablets</td><td>"Clean Ingredients Only", "50/50 MIX", "More of What Matters"; các cam kết kỹ thuật chuyển ra mặt sau</td></tr>
      <tr><td>Dấu chất lượng</td><td>USDA Organic</td><td>USDA Organic, sản xuất tại cơ sở cGMP, Non-GMO, kiểm nghiệm bởi phòng thí nghiệm độc lập (Third Party Lab Tested)</td></tr>
      <tr><td>Công thức</td><td colspan="2">Giống nhau: 6 viên = 3 g, gồm 1,5 g spirulina hữu cơ (<i>Arthrospira platensis</i>) và 1,5 g chlorella hữu cơ (<i>Chlorella vulgaris</i>); 120 lần dùng; Other ingredients: None</td></tr>
      <tr><td>Bảng Supplement Facts</td><td>Ghi chi tiết: 11 kcal, đạm 1,8 g, vitamin A, B6, B12 2,1 mcg (88% DV), E, folate, biotin, kẽm, magie, sắt 1,6 mg, diệp lục 55 mg</td><td>Ghi gọn: 5 kcal, đạm 1,5 g, diệp lục tự nhiên khoảng 41 mg</td></tr>
      <tr><td>Đơn vị phân phối</td><td>Micro Ingredients, 4951 Holt Blvd, Suite A, Montclair, CA 91763</td><td>Micro Ingredients, 4382 Mission Blvd, Montclair, CA 91763</td></tr>
      <tr><td>Chứng nhận hữu cơ</td><td colspan="2">Organic Certifiers (cả hai mẫu)</td></tr>
      <tr><td>Số lô, hạn dùng</td><td colspan="2">In phun mực đen trực tiếp trên túi, dạng LOT#… EXP: tháng/năm (hai mẫu Duy Vo chụp đều hạn 03/2028)</td></tr>
      <tr><td>Cảnh báo trên nhãn</td><td>Có thể chứa thành phần từ động vật có vỏ (allergy alert)</td><td>Cảnh báo theo luật bang California (Prop 65) về chì; nhãn ghi rõ cảnh báo này do luật California yêu cầu và không có nghĩa sản phẩm không an toàn</td></tr>
    </tbody>
  </table></div>
  <p>Vì sao số liệu trên bảng khác nhau? Mẫu mới chỉ công bố các mục bắt buộc, còn mẫu cũ liệt kê thêm vitamin và khoáng chất. Hàm lượng tảo trong mỗi lần dùng vẫn giữ nguyên 1,5 g + 1,5 g. Một phần chênh lệch (như diệp lục 55 mg và 41 mg) là dao động tự nhiên giữa các lô nguyên liệu. Mẫu mới ghi rõ "Natural color variation may occur", màu viên có thể đậm nhạt khác nhau giữa các lô.</p>
  <p>Cảnh báo Prop 65 thường gặp trên thực phẩm thực vật bán ở California, vì đất và nước tự nhiên luôn có khoáng chất vết. Đây là lý do Duy Vo chú trọng tảo có kiểm nghiệm kim loại nặng (xem <a href="#chon-tao">bốn điểm kiểm soát</a>). Mẫu mới in thêm dấu kiểm nghiệm độc lập. Khi nhận hàng, dù là mẫu cũ hay mẫu mới, bà con đối chiếu thêm nhãn phụ tiếng Việt, số lô và hạn dùng.</p>'),
    'Uống gần bữa ăn để dạ dày dễ chịu hơn.',
    'Duy Vo uống sau bữa sáng (cùng bột Greens và cỏ lúa mì, cách bữa 90 đến 120 phút) và sau bữa trưa khoảng 90 phút; xem <a href="/bai-viet/vi-sao-la-bo-3#mot-ngay">lịch dùng hằng ngày</a>.'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'spirulina-chlorella';
UPDATE articles SET content_html = REPLACE(REPLACE(content_html,
    '<div class="day">
    <div>Sáng dậy</div><div>1 ly nước ấm. Pha 1 muỗng Greens và 2 muỗng cà phê bột cỏ lúa mì với khoảng 350 ml nước ấm.</div>
    <div>Bữa sáng</div><div>Tảo: 5 ngày đầu 2 viên mỗi ngày; sau đó 6 viên mỗi ngày chia 3 lần sáng, trưa, chiều, mỗi lần với khoảng 200 ml nước ấm. Bữa sáng nên đủ chất (ví dụ cháo gạo lứt, xôi đậu, bánh mì nguyên cám).</div>
    <div>Trưa, tối</div><div>Mâm cơm có rau xanh, củ, đậu hoặc đạm. Bộ 3 không thay phần rau này.</div>
    <div>Lưu ý</div><div>Cà phê, trà uống cách ít nhất 1 giờ. Tuần đầu dùng nửa liều mỗi loại để cơ thể làm quen.</div>
  </div>',
    '<p>Đây là lịch Duy Vo đang áp dụng mỗi ngày. Bộ 3 được dùng <strong>sau bữa ăn</strong>, cách một khoảng để không chồng lên lúc tiêu hoá bữa chính, và đi cùng các món thực dưỡng khác trong ngày.</p>
  <div class="day">
    <div>Sáng và chiều, trước bữa ăn 15 đến 30 phút</div><div>Canh dưỡng sinh, 2 lần mỗi ngày.</div>
    <div>Sau canh dưỡng sinh 15 đến 30 phút</div><div>Sắn dây pha với nước tương tamari Nhật.</div>
    <div>Sau bữa sáng 90 đến 120 phút</div><div><b>Bộ 3 dinh dưỡng:</b> pha 1 muỗng Organic Greens và 2 muỗng cà phê bột cỏ lúa mì với khoảng 350 ml nước ấm, uống kèm tảo xoắn.</div>
    <div>Sau bữa trưa khoảng 90 phút</div><div><b>Tảo xoắn</b> lần hai, uống với khoảng 200 ml nước ấm.</div>
    <div>15:30 chiều</div><div>Men vi sinh (probiotics), uống cố định một giờ mỗi ngày.</div>
    <div>Bữa chính</div><div>Mâm cơm có rau xanh, củ, đậu hoặc đạm. Bộ 3 không thay phần rau này, cũng không thay bữa ăn.</div>
    <div>Lưu ý</div><div>Tảo: 5 ngày đầu 2 viên mỗi ngày, sau đó 6 viên mỗi ngày chia làm các lần như trên. Cà phê, trà uống cách ít nhất 1 giờ. Tuần đầu dùng nửa liều Greens và cỏ lúa mì để cơ thể làm quen.</div>
  </div>
  <figure><img src="/media/img/lich-dung-bo-3-hang-ngay.jpg" alt="Sơ đồ lịch dùng hằng ngày của Duy Vo: canh dưỡng sinh trước bữa ăn sáng và chiều, sắn dây với nước tương tamari, bộ 3 dinh dưỡng sau bữa sáng 90 đến 120 phút, tảo xoắn sau bữa trưa 90 phút, men vi sinh lúc 15:30" width="896" height="1200" loading="lazy" decoding="async" style="max-width:480px;width:100%;height:auto;border-radius:16px"><figcaption>Lịch dùng hằng ngày Duy Vo đang áp dụng. Đây là kinh nghiệm cá nhân; mỗi người nên hỏi tư vấn để điều chỉnh theo thể trạng và giờ giấc của mình.</figcaption></figure>
'),
    '<h2 id="mot-ngay">Một ngày dùng bộ 3 mẫu</h2>',
    '<h2 id="mot-ngay">Một ngày dùng bộ 3: lịch thực tế của Duy Vo</h2>'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'vi-sao-la-bo-3';
UPDATE articles SET content_html = REPLACE(REPLACE(REPLACE(content_html,
    'Hũ trong ảnh là mẫu trước 242 g; mẫu "New Look" hiện tại 244 g.',
    'Hũ trong ảnh là mẫu trước 242 g. Mẫu "New Look" hiện có hai cỡ 244 g và 305 g, xem bảng bên dưới.'),
    'Hũ trong ảnh là mẫu trước 242 g. Mẫu "New Look" hiện có hai cỡ 244 g và 305 g, xem bảng bên dưới.</figcaption></figure>',
    'Hũ trong ảnh là mẫu trước 242 g. Mẫu "New Look" hiện có hai cỡ 244 g và 305 g, xem bảng bên dưới.</figcaption></figure>
  <h3 id="cac-phien-ban">Các phiên bản hũ Organic Greens</h3>
  <p>Purely Inspired đổi bao bì nhiều lần. Ảnh dưới đây là hũ <strong>New Look 305 g (30 lần dùng)</strong>, mẫu mới nhất Duy Vo đang dùng: mặt trước, mặt bên và bảng Supplement Facts.</p>
  <figure><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:18px 0"><img src="/media/img/organic-greens-305-truoc.jpg" alt="Mặt trước hũ Organic Greens New Look 305 g, 30 servings, USDA Organic, 18 vitamins and minerals, 39 superfoods, active probiotics" width="600" height="960" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;margin:0"><img src="/media/img/organic-greens-305-mat-ben.jpg" alt="Mặt bên hũ Organic Greens 305 g: Clean and Green Goodness, cỏ lúa mì, cỏ lúa mạch, cỏ linh lăng, spirulina, chlorella, hũ làm từ 30% nhựa tái chế" width="600" height="992" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;margin:0"><img src="/media/img/organic-greens-305-nhan.jpg" alt="Bảng Supplement Facts hũ Organic Greens 305 g: muỗng 10 g, khoảng 30 lần dùng, chứng nhận hữu cơ CCOF, Made in USA, LactoSpore" width="900" height="1094" loading="lazy" decoding="async" style="width:100%;height:auto;border-radius:14px;margin:0"></div><figcaption>Organic Greens New Look 305 g, ảnh chụp thực tế. Bảng thành phần mỗi muỗng 10 g giống hệt mẫu 244 g.</figcaption></figure>
  <div class="tbl"><table>
    <thead><tr><th></th><th>Mẫu trước</th><th>New Look 244 g</th><th>New Look 305 g (mới nhất)</th></tr></thead>
    <tbody>
      <tr><td>Khối lượng tịnh</td><td>8,54 oz (242 g)</td><td>8,61 oz (244 g)</td><td>10,75 oz (305 g)</td></tr>
      <tr><td>Số lần dùng</td><td>24</td><td>24</td><td>30</td></tr>
      <tr><td>Nhận diện</td><td>Nắp xanh lá, nhãn trắng</td><td colspan="2">Nắp trắng, hũ trong thấy bột, nhãn xanh lá, chữ "New Look", hình táo, việt quất, anh đào, rau bina</td></tr>
      <tr><td>Một muỗng 10 g</td><td colspan="3">40 kcal, 0 g đường, 18 vitamin và khoáng chất (biotin 250%, crom 86%, B12 63%, sắt 25% DV...), 39 siêu thực phẩm, LactoSpore <i>B. coagulans</i> MTCC 5856</td></tr>
    </tbody>
  </table></div>
  <p>Các chi tiết trên nhãn mẫu 305 g để đối chiếu hàng thật:</p>
  <ul>
    <li><strong>Chứng nhận hữu cơ CCOF</strong>, phân phối bởi Iovate Health Sciences U.S.A. Inc., Wilmington, Delaware.</li>
    <li><strong>Made in USA</strong> (từ nguyên liệu trong nước và nhập khẩu), logo LactoSpore là thương hiệu đăng ký của Sabinsa Corporation.</li>
    <li>Thành phần khác: steviol glycoside từ lá stevia hữu cơ, maltodextrin hữu cơ, tinh bột bắp hữu cơ, silicon dioxide. <strong>Có mè</strong>; sản xuất ở cơ sở có chế biến sữa, trứng, đậu phộng, hạt cây, đậu nành, cá, lúa mì.</li>
    <li>Dành cho người lớn; không dùng khi mang thai hoặc cho con bú; hỏi bác sĩ nếu đang có bệnh lý.</li>
    <li>Mặt bên có 5 biểu tượng: Non GMO, Vegan Friendly, Gluten Free, No Sugar, No Artificial Sweeteners, Flavors or Colors. Hũ làm từ 30% nhựa tái chế (trừ nắp và nhãn).</li>
    <li>Số lô và hạn dùng in trên đáy hoặc thân hũ ("For lot no. and expiry date: see bottle").</li>
  </ul>'),
    '(bản Unflavored, hũ 244 g, 24 lần dùng)',
    '(bản Unflavored, hũ 244 g 24 lần dùng hoặc hũ mới 305 g 30 lần dùng)'),
  updated_at = CURRENT_TIMESTAMP
WHERE slug = 'organic-greens';

-- Bài mới: hướng dẫn cách dùng bộ 3 (liều, cách pha, lịch trong ngày, tuần đầu, bảo quản, ai cần hỏi bác sĩ)
INSERT OR REPLACE INTO articles (slug,title,excerpt,topic,is_pillar,content_html,cover_url,health_sensitive,status) VALUES ('huong-dan-dung-bo-3','Hướng dẫn dùng bộ 3 mỗi ngày: liều, cách pha, giờ uống','Liều từng sản phẩm, cách pha ly xanh 350 ml, giờ uống sau bữa ăn, lịch làm quen tuần đầu, bảo quản và ai cần hỏi bác sĩ trước khi dùng. Biên soạn và cá nhân hoá bởi Duy Vo.','bo3',1,'
  <div class="sum"><b>Tóm tắt nhanh</b><ol>
    <li><b>Liều mỗi ngày:</b> 6 viên tảo (3 g), 1 muỗng Organic Greens (10 g), 2 muỗng cà phê bột cỏ lúa mì non.</li>
    <li><b>Cách pha:</b> Greens và cỏ lúa mì pha chung với khoảng 350 ml nước ấm. Tảo uống với nước ấm, khoảng 200 ml mỗi lần.</li>
    <li><b>Thời điểm:</b> sau bữa ăn. Duy Vo dùng bộ 3 sau bữa sáng 90 đến 120 phút, và uống tảo lần hai sau bữa trưa khoảng 90 phút.</li>
    <li><b>Tuần đầu:</b> 5 ngày đầu chỉ 2 viên tảo mỗi ngày, nửa liều Greens và cỏ lúa mì, rồi tăng dần.</li>
    <li>Bộ 3 là thực phẩm bổ sung, <b>không thay bữa ăn</b> và không thay rau tươi.</li>
  </ol></div>

  <h2 id="lieu">Liều dùng từng sản phẩm</h2>
  <div class="tbl"><table>
    <thead><tr><th>Sản phẩm</th><th>Một ngày</th><th>Theo nhãn nhà sản xuất</th><th>Một gói/hũ dùng được</th></tr></thead>
    <tbody>
      <tr><td><a href="/bai-viet/spirulina-chlorella">Tảo Spirulina Chlorella</a> (Micro Ingredients)</td><td>6 viên = 3 g, chia 2 đến 3 lần</td><td>"Adults take 6 tablets daily"</td><td>720 viên, khoảng 120 ngày</td></tr>
      <tr><td>Hoặc NOW Organic Spirulina 500 mg</td><td>6 viên = 3 g</td><td>"Serving Size 6 Tablets"</td><td>500 viên, khoảng 83 ngày</td></tr>
      <tr><td><a href="/bai-viet/organic-greens">Organic Greens</a></td><td>1 muỗng 10 g (muỗng có sẵn trong hũ)</td><td>1 muỗng với 240 ml nước hoặc đồ uống</td><td>244 g: 24 ngày; 305 g: 30 ngày</td></tr>
      <tr><td><a href="/bai-viet/co-lua-mi-non">Bột cỏ lúa mì non</a></td><td>2 muỗng cà phê</td><td>1 muỗng đầy khoảng 3 g</td><td>454 g, khoảng 151 lần dùng theo nhãn</td></tr>
    </tbody>
  </table></div>

  <h2 id="cach-pha">Cách pha ly xanh mỗi sáng</h2>
  <ol>
    <li><strong>Chuẩn bị:</strong> Bình lắc có nắp hoặc ly lớn, khoảng 350 ml nước ấm (không dùng nước sôi để giữ lợi khuẩn và vitamin).</li>
    <li><strong>Cho bột:</strong> 1 muỗng Organic Greens và 2 muỗng cà phê bột cỏ lúa mì non. Dùng muỗng khô để bột trong hũ, túi không vón.</li>
    <li><strong>Lắc đều:</strong> Đậy nắp, lắc 15 đến 20 giây vì bột dễ lắng. Có thể vắt thêm vài lát chanh hoặc pha với nước cam để dễ uống.</li>
    <li><strong>Uống kèm tảo:</strong> Uống ly xanh cùng lượt tảo của buổi sáng, thêm khoảng 200 ml nước ấm cho phần viên tảo.</li>
  </ol>
  <figure class="vid" data-yt="b0lddYOYRl0" data-start="0" data-title="Hướng dẫn dùng bột siêu thực phẩm và bột cỏ lúa mì non" style="margin:22px 0"><figcaption><b>Video Duy Vo:</b> pha bột siêu thực phẩm và bột cỏ lúa mì non bằng sản phẩm thật.</figcaption></figure>

  <h2 id="lich">Lịch dùng trong ngày</h2>
  <p>Duy Vo dùng bộ 3 <strong>sau bữa ăn, cách bữa một khoảng</strong>, để không chồng lên lúc tiêu hoá bữa chính:</p>
  <div class="day">
    <div>Sau bữa sáng 90 đến 120 phút</div><div>Ly xanh (Greens + cỏ lúa mì) và tảo lần một.</div>
    <div>Sau bữa trưa khoảng 90 phút</div><div>Tảo lần hai, với khoảng 200 ml nước ấm.</div>
    <div>Cả ngày</div><div>Uống đủ nước. Cà phê, trà uống cách bộ 3 ít nhất 1 giờ.</div>
  </div>
  <figure><img src="/media/img/lich-dung-bo-3-hang-ngay.jpg" alt="Sơ đồ lịch dùng hằng ngày của Duy Vo: canh dưỡng sinh, sắn dây với nước tương tamari, bộ 3 sau bữa sáng 90 đến 120 phút, tảo xoắn sau bữa trưa 90 phút, men vi sinh lúc 15:30" width="896" height="1200" loading="lazy" decoding="async" style="max-width:480px;width:100%;height:auto;border-radius:16px"><figcaption>Lịch đầy đủ Duy Vo đang áp dụng, gồm cả các món thực dưỡng khác trong ngày. Xem giải thích từng mốc ở bài <a href="/bai-viet/vi-sao-la-bo-3#mot-ngay">Vì sao là bộ 3</a>.</figcaption></figure>
  <figure class="vid" data-yt="-_0899d2oCU" data-start="0" data-title="Cách dùng tảo xoắn Spirulina mỗi ngày" style="margin:22px 0"><figcaption><b>Video Duy Vo:</b> cách dùng viên tảo hằng ngày.</figcaption></figure>

  <h2 id="tuan-dau">Tuần đầu: làm quen từ từ</h2>
  <div class="grp">
    <div><b>Ngày 1 đến 5</b>Tảo 2 viên mỗi ngày. Greens nửa muỗng, cỏ lúa mì 1 muỗng cà phê.</div>
    <div><b>Từ ngày 6</b>Tảo tăng lên 6 viên mỗi ngày, chia 2 đến 3 lần. Greens 1 muỗng, cỏ lúa mì 2 muỗng cà phê.</div>
    <div><b>Dấu hiệu thường gặp</b>Phân sẫm màu xanh những ngày đầu do chất diệp lục, thường vô hại. Hơi đầy bụng thì giữ liều thấp thêm vài ngày.</div>
    <div><b>Duy trì</b>Dùng đều mỗi ngày quan trọng hơn dùng nhiều. Kết hợp mâm cơm nhiều rau, củ, đậu.</div>
  </div>

  <h2 id="bao-quan">Bảo quản và kiểm tra khi nhận hàng</h2>
  <ul>
    <li>Đậy kín, để nơi khô ráo, thoáng mát, tránh nắng. Kéo kín miệng túi zip của tảo và cỏ lúa mì sau mỗi lần lấy.</li>
    <li>Kiểm tra số lô (LOT) và hạn dùng (EXP) in trên bao bì, cùng nhãn phụ tiếng Việt của đơn vị nhập khẩu.</li>
    <li>Hãng đổi mẫu bao bì thường xuyên. Đối chiếu ảnh thật các mẫu cũ và mới ở bài <a href="/bai-viet/spirulina-chlorella#hai-mau-bao-bi">tảo</a> và bài <a href="/bai-viet/organic-greens#cac-phien-ban">Organic Greens</a>.</li>
  </ul>

  <h2 id="hoi-bac-si">Ai nên hỏi bác sĩ trước khi dùng</h2>
  <div class="warn"><b>Cần hỏi bác sĩ trước khi dùng nếu:</b> đang mang thai hoặc cho con bú (nhãn Organic Greens ghi không dùng trong trường hợp này), đang dùng thuốc chống đông như warfarin, có bệnh tự miễn hoặc dùng thuốc ức chế miễn dịch, bị phenylketon niệu (PKU), đang điều trị bệnh hoặc dùng thuốc thường xuyên, dị ứng với mè, lúa mì hoặc hải sản có vỏ. Organic Greens dành cho người lớn; không tự ý cho trẻ em dùng.</div>
  <p>Mỗi người có thể trạng khác nhau. Liều và giờ uống ở đây là theo nhãn sản phẩm và kinh nghiệm cá nhân của Duy Vo, không phải chỉ định y khoa.</p>

  <h2 id="nguon">Nguồn tham khảo</h2>
  <ol class="refs">
    <li>Nhãn Supplement Facts và Suggested Use của Micro Ingredients Organic Spirulina Chlorella (mẫu cũ và mẫu mới), NOW Certified Organic Spirulina 500 mg, Purely Inspired Organic Greens (244 g, 305 g), Micro Ingredients Organic Wheat Grass Powder 454 g. Ảnh chụp thực tế của Duy Vo.</li>
    <li>Hướng dẫn sử dụng bộ 3 của Thực Dưỡng Phúc Thọ.</li>
  </ol>
','/media/img/lich-dung-bo-3-hang-ngay.jpg',0,'published');
