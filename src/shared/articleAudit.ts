export interface ArticleAuditInput {
  title: string;
  excerpt: string;
  coverUrl: string;
  contentHtml: string;
  healthSensitive: boolean;
}

export interface AuditIssue {
  id: string;
  label: string;
  detail: string;
  action?: "enable-health-sensitive";
}

export interface ArticleAuditReport {
  score: number;
  blockers: AuditIssue[];
  warnings: AuditIssue[];
  passes: AuditIssue[];
}

const DISCLAIMER_PATTERNS = [
  /không\s+(?:phải\s+là\s+)?thuốc\s+chữa\s+bệnh/gi,
  /không\s+có\s+tác\s+dụng\s+thay\s+thế\s+thuốc\s+chữa\s+bệnh/gi,
  /không\s+thay\s+thế\s+thuốc\s+chữa\s+bệnh/gi,
  /không\s+thay\s+thế\s+thuốc/gi,
  /không\s+chữa\s+bệnh/gi,
  /không\s+cam\s+kết\s+hiệu\s+quả/gi,
];

const FORBIDDEN_CLAIMS: { pattern: RegExp; phrase: string }[] = [
  { pattern: /chữa\s+khỏi/i, phrase: "chữa khỏi" },
  { pattern: /đặc\s+trị/i, phrase: "đặc trị" },
  { pattern: /tiêu\s+diệt\s+ung\s+thư/i, phrase: "tiêu diệt ung thư" },
  { pattern: /thay\s+thế\s+thuốc/i, phrase: "thay thế thuốc" },
  { pattern: /khỏi\s+hẳn/i, phrase: "khỏi hẳn" },
  { pattern: /chữa\s+dứt\s+điểm/i, phrase: "chữa dứt điểm" },
  { pattern: /trị\s+dứt\s+điểm/i, phrase: "trị dứt điểm" },
  { pattern: /cam\s+kết\s+hiệu\s+quả/i, phrase: "cam kết hiệu quả" },
  { pattern: /chữa\s+bệnh/i, phrase: "chữa bệnh" },
];

const HEALTH_SENSITIVE_KEYWORDS: RegExp[] = [
  /tiểu\s+đường/i,
  /ung\s+thư/i,
  /suy\s+gan/i,
  /suy\s+thận/i,
  /tai\s+biến/i,
  /huyết\s+áp\s+cao/i,
  /xạ\s+trị/i,
  /h[oó]a\s+trị/i,
];

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Kiểm tra tự động tuân thủ quy định TPCN và tiêu chuẩn SEO trước khi đăng bài. */
export function auditArticleDraft(input: ArticleAuditInput): ArticleAuditReport {
  const blockers: AuditIssue[] = [];
  const warnings: AuditIssue[] = [];
  const passes: AuditIssue[] = [];

  const title = input.title.trim();
  const excerpt = input.excerpt.trim();
  const coverUrl = input.coverUrl.trim();
  const plainBody = stripHtml(input.contentHtml);
  let combinedForClaims = `${title}\n${excerpt}\n${plainBody}`;
  for (const pat of DISCLAIMER_PATTERNS) {
    combinedForClaims = combinedForClaims.replace(pat, " ");
  }

  // 1. Kiểm tra cụm từ cấm (tuyên bố chữa bệnh)
  const matchedClaims = FORBIDDEN_CLAIMS.filter((c) => c.pattern.test(combinedForClaims)).map((c) => c.phrase);
  if (matchedClaims.length > 0) {
    blockers.push({
      id: "forbidden-claims",
      label: "Phát hiện cụm từ tuyên bố chữa bệnh / cam kết hiệu quả",
      detail: `Cần rà soát hoặc diễn đạt lại theo chuẩn thực phẩm bổ sung: "${matchedClaims.join('", "')}".`,
    });
  } else {
    passes.push({
      id: "clean-claims",
      label: "Ngôn từ tuân thủ quy định thực phẩm bổ sung",
      detail: "Không phát hiện cụm từ khẳng định chữa bệnh hoặc thay thế thuốc.",
    });
  }

  // 2. Kiểm tra từ khoá bệnh lý vs cờ Nhạy cảm sức khoẻ
  const combinedRaw = `${title}\n${excerpt}\n${plainBody}`;
  const healthHits = HEALTH_SENSITIVE_KEYWORDS.filter((re) => re.test(combinedRaw));
  if (healthHits.length > 0 && !input.healthSensitive) {
    warnings.push({
      id: "health-sensitive-flag",
      label: "Bài có nhắc bệnh lý nhưng chưa bật cờ Nhạy cảm sức khoẻ",
      detail: "Nên bật cờ này để tự động ẩn khối tư vấn sản phẩm và giữ bài viết tuân thủ chặt chẽ.",
      action: "enable-health-sensitive",
    });
  } else if (input.healthSensitive) {
    passes.push({
      id: "health-sensitive-ok",
      label: "Đã bật bảo vệ nội dung nhạy cảm sức khoẻ",
      detail: "Khối tư vấn sản phẩm sẽ tự ẩn trên bài công khai.",
    });
  }

  // 3. Độ dài tiêu đề SEO
  if (title.length < 20 || title.length > 80) {
    warnings.push({
      id: "title-length",
      label: `Tiêu đề hiện ${title.length} ký tự (nên trong khoảng 25–75 ký tự)`,
      detail: "Tiêu đề gọn rõ giúp hiển thị trọn vẹn trên kết quả tìm kiếm Google và khi chia sẻ Zalo.",
    });
  } else {
    passes.push({
      id: "title-ok",
      label: `Độ dài tiêu đề đạt chuẩn (${title.length} ký tự)`,
      detail: "Hiển thị gọn đẹp trên kết quả tìm kiếm và thẻ chia sẻ.",
    });
  }

  // 4. Độ dài mô tả ngắn (meta description)
  if (excerpt.length < 70 || excerpt.length > 240) {
    warnings.push({
      id: "excerpt-length",
      label: `Tóm tắt ngắn hiện ${excerpt.length} ký tự (nên từ 80–220 ký tự)`,
      detail: "Đoạn tóm tắt dùng làm thẻ meta description cho Google và mô tả khi gửi link qua Zalo.",
    });
  } else {
    passes.push({
      id: "excerpt-ok",
      label: `Tóm tắt ngắn đạt chuẩn SEO (${excerpt.length} ký tự)`,
      detail: "Đủ thông tin để người đọc nắm ý chính ngay trên trang tìm kiếm.",
    });
  }

  // 5. Cấu trúc mục H2
  const h2Count = (input.contentHtml.match(/<h2\b/gi) ?? []).length;
  if (h2Count === 0) {
    warnings.push({
      id: "missing-h2",
      label: "Chưa có tiêu đề mục lớn (H2)",
      detail: "Thêm ít nhất 1–2 mục H2 để tự động tạo Mục lục nổi và giúp người đọc dễ lướt bài.",
    });
  } else {
    passes.push({
      id: "h2-ok",
      label: `Có ${h2Count} mục lớn (H2) cho Mục lục tự động`,
      detail: "Cấu trúc bài rõ ràng, dễ theo dõi trên điện thoại.",
    });
  }

  // 6. Kiểm tra ảnh thiếu alt
  const imgTags = input.contentHtml.match(/<img\b[^>]*>/gi) ?? [];
  const missingAlt = imgTags.filter((tag) => !/\balt\s*=\s*["'][^"']+["']/i.test(tag)).length;
  if (missingAlt > 0) {
    warnings.push({
      id: "img-alt",
      label: `${missingAlt} ảnh trong bài chưa có mô tả (alt)`,
      detail: "Thêm mô tả ảnh giúp tăng khả năng tiếp cận và tối ưu tìm kiếm hình ảnh.",
    });
  } else if (imgTags.length > 0) {
    passes.push({
      id: "img-alt-ok",
      label: `Tất cả ${imgTags.length} ảnh đều có mô tả alt`,
      detail: "Tốt cho SEO hình ảnh và trình đọc màn hình.",
    });
  }

  // 7. Ảnh bìa OG chia sẻ
  if (!coverUrl) {
    warnings.push({
      id: "missing-cover",
      label: "Chưa chọn ảnh bìa / ảnh chia sẻ OG",
      detail: "Nên chọn ảnh thực tế hoặc ảnh OG 1200×630 từ Kho sơ đồ để bài nổi bật khi chia sẻ.",
    });
  } else {
    passes.push({
      id: "cover-ok",
      label: coverUrl.endsWith(".og.png") ? "Đang dùng ảnh OG 1200×630 từ Sơ đồ" : "Đã thiết lập ảnh bìa chia sẻ",
      detail: coverUrl,
    });
  }

  // 8. Liên kết nội bộ
  const hasInternalLink = /href=["']\/(?:bai-viet|kien-thuc|lap-lich|so-do|thu-vien-tai-lieu|video)/i.test(
    input.contentHtml,
  );
  if (!hasInternalLink) {
    warnings.push({
      id: "internal-links",
      label: "Chưa có liên kết nội bộ sang bài khác hoặc công cụ",
      detail: "Gắn 1–2 liên kết đến bài trụ cột, /lap-lich hoặc /kien-thuc giúp giữ chân người đọc và tăng SEO.",
    });
  } else {
    passes.push({
      id: "internal-links-ok",
      label: "Có liên kết nội bộ kết nối mạch kiến thức",
      detail: "Giúp Google hiểu cấu trúc chủ đề và dẫn dắt người đọc tiếp tục tìm hiểu.",
    });
  }

  const rawScore = 100 - blockers.length * 35 - warnings.length * 9;
  const score = Math.max(0, Math.min(100, rawScore));

  return { score, blockers, warnings, passes };
}
