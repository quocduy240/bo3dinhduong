import { SITE_NAME } from "@shared/brand";
import type { Context } from "hono";
import type { AppBindings } from "../../../core/env";
import { container } from "../../../container";
import { getArticle } from "../../articles/application/useCases";
import { cached } from "../../../core/http/cache";
import { FAQ } from "../../../../shared/faq";
import { expandDiagramShortcodes } from "@shared/diagramShortcode";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * SEO cho ứng dụng React: Worker dùng HTMLRewriter chèn sẵn tiêu đề, meta, JSON-LD và nội dung bài
 * vào index.html. Google và Zalo/Facebook đọc được ngay, người dùng thấy chữ trước khi JS tải xong.
 */
export async function prerenderArticle(c: Context<AppBindings>) {
  const slug = c.req.param("slug") ?? "";
  const shell = await c.env.ASSETS.fetch(new Request(new URL("/index.html", c.req.url)));
  let a;
  try {
    const { articles, videoQuery } = container(c.env);
    a = await cached(c.env.CACHE, `articles:one:${slug}`, 300, () => getArticle(articles, videoQuery, slug));
  } catch {
    return new Response(shell.body, { status: 404, headers: shell.headers });
  }
  const url = `${c.env.SITE_URL}/bai-viet/${a.slug}`;
  const image = a.coverUrl ? new URL(a.coverUrl, c.env.SITE_URL).toString() : `${c.env.SITE_URL}/img/bo3-thuc-te.jpg`;
  const ld = {
    "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.excerpt, image, url,
    inLanguage: "vi", dateModified: a.updatedAt,
    author: { "@type": "Person", name: "Duy Vo", url: "https://www.youtube.com/@quocduy2401" },
    publisher: { "@type": "Organization", name: SITE_NAME, url: c.env.SITE_URL },
  };
  const ogDims = image.endsWith(".og.png")
    ? `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`
    : "";
  const head = `<meta name="description" content="${esc(a.excerpt)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(a.title)}">
<meta property="og:description" content="${esc(a.excerpt)}"><meta property="og:image" content="${image}">${ogDims}<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
  return new HTMLRewriter()
    .on('meta[name="description"]', { element: (el) => { el.remove(); } })
    .on("title", { element: (el) => { el.setInnerContent(`${a.title} | ${SITE_NAME}`); } })
    .on("head", { element: (el) => { el.append(head, { html: true }); } })
    .on("div#root", { element: (el) => {
      el.setInnerContent(`<main class="ssr-article prose-bo3"><h1>${esc(a.title)}</h1>${expandDiagramShortcodes(a.contentHtml)}</main>`, { html: true });
    } })
    .transform(shell);
}

type StaticPage = { title: string; description: string; h1: string; intro: string; type: "WebSite" | "CollectionPage" | "WebPage" };

/** Thông tin SEO cho các trang tĩnh của React (trang chủ, bản đồ kiến thức, thư viện, video). */
export const STATIC_PAGES: Record<string, StaticPage> = {
  "/": {
    title: "Chăm sóc sức khoẻ chủ động | Bộ 3 dinh dưỡng xanh: tảo Spirulina Chlorella, cỏ lúa mì non, Organic Greens",
    description: "Chuyên trang kiến thức chuyên sâu về bộ 3 dinh dưỡng xanh: tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens. Thành phần, tiêu chuẩn chất lượng Mỹ, nghiên cứu, cách dùng. Biên soạn và cá nhân hoá bởi Duy Vo.",
    h1: "Bộ 3 dinh dưỡng xanh",
    intro: "Tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens: phân tích thành phần, cách đọc nhãn thật, mức bằng chứng khoa học và cách dùng hằng ngày.",
    type: "WebSite",
  },
  "/kien-thuc": {
    title: "Bản đồ kiến thức bộ 3 dinh dưỡng | Chăm sóc sức khoẻ chủ động",
    description: "Lộ trình đọc, bảng so sánh bộ 3, dưỡng chất chính, chuỗi chất lượng, mức bằng chứng, hiểu lầm thường gặp và từ điển thuật ngữ về tảo, cỏ lúa mì non, Organic Greens.",
    h1: "Bản đồ kiến thức",
    intro: "Các chủ đề, lộ trình đọc theo nhu cầu và từ điển thuật ngữ, liên kết chặt với nhau để đọc sâu mà không cần rời trang.",
    type: "CollectionPage",
  },
  "/thu-vien-tai-lieu": {
    title: "Thư viện tài liệu: nghiên cứu, sách, tổ chức | Chăm sóc sức khoẻ chủ động",
    description: "Thư viện nghiên cứu khoa học, sách và tài liệu của các tổ chức uy tín về tảo Spirulina, Chlorella, cỏ lúa mì và rau xanh, có ghi mức bằng chứng.",
    h1: "Thư viện tài liệu",
    intro: "Nghiên cứu, sách và tài liệu của nhiều nhà khoa học và tổ chức trên thế giới, lọc theo chủ đề và mức bằng chứng.",
    type: "CollectionPage",
  },
  "/cach-bien-soan": {
    title: "Cách Duy Vo biên soạn: nguồn, mức bằng chứng, nguyên tắc | Chăm sóc sức khoẻ chủ động",
    description: "Ai biên soạn chuyên trang bộ 3 dinh dưỡng, thông tin lấy từ đâu, cách xếp mức bằng chứng, nguyên tắc tuân thủ quy định thực phẩm bổ sung và cách cập nhật nội dung.",
    h1: "Cách Duy Vo biên soạn",
    intro: "Nguồn thông tin, cách xếp mức bằng chứng, nguyên tắc tuân thủ và quy trình cập nhật có kiểm duyệt của chuyên trang.",
    type: "WebPage",
  },
  "/tai-tro": {
    title: "Tài trợ Duy Vo | Chăm sóc sức khoẻ chủ động",
    description: "Đồng hành cùng Duy Vo: tài trợ giúp có thêm thời gian trải nghiệm thực tế, nghiên cứu và chia sẻ kiến thức chăm sóc sức khoẻ chủ động cho cộng đồng người Việt.",
    h1: "Tài trợ Duy Vo",
    intro: "Chuyển khoản ngân hàng (mã VietQR) hoặc PayPal. Chân thành cảm ơn quý nhà tài trợ.",
    type: "WebPage",
  },
  "/giao-luu": {
    title: "Giao lưu với Duy Vo | Chăm sóc sức khoẻ chủ động",
    description: "Giao lưu, chia sẻ kinh nghiệm chăm sóc sức khoẻ chủ động qua ăn uống và lối sống cùng Duy Vo.",
    h1: "Giao lưu với Duy Vo",
    intro: "Mô tả nhu cầu, trả lời câu hỏi xác thực để nhận Zalo và email của Duy Vo.",
    type: "WebPage",
  },
  "/video": {
    title: "Video Duy Vo về bộ 3 dinh dưỡng | Chăm sóc sức khoẻ chủ động",
    description: "Video Duy Vo chia sẻ cách dùng thực tế tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens, tự cập nhật từ kênh YouTube @quocduy2401.",
    h1: "Video Duy Vo",
    intro: "Video dùng sản phẩm thật từ kênh YouTube Duy Vo, tự cập nhật khi có video mới.",
    type: "CollectionPage",
  },
  "/so-do": {
    title: "Kho sơ đồ & Infographic Bộ 3 dinh dưỡng | Chăm sóc sức khoẻ chủ động",
    description: "Bộ sưu tập sơ đồ trực quan và infographic tiếng Việt về lịch dùng Bộ 3, chuỗi chất lượng kiểm nghiệm, mức bằng chứng và kiến thức tảo, cỏ lúa mì, Organic Greens.",
    h1: "Kho sơ đồ & Infographic",
    intro: "Sơ đồ trực quan và infographic tóm tắt ngắn gọn giúp nắm nhanh kiến thức Bộ 3 dinh dưỡng xanh, chạm để phóng to hoặc tải về điện thoại.",
    type: "CollectionPage",
  },
};

export async function prerenderStatic(c: Context<AppBindings>) {
  const path = new URL(c.req.url).pathname.replace(/\/$/, "") || "/";
  const page = STATIC_PAGES[path];
  const shell = await c.env.ASSETS.fetch(new Request(new URL("/index.html", c.req.url)));
  if (!page) return shell;
  const url = `${c.env.SITE_URL}${path === "/" ? "/" : path}`;
  const image = `${c.env.SITE_URL}/img/bo3-thuc-te.jpg`;
  let pillars: { slug: string; title: string; excerpt: string }[] = [];
  try {
    pillars = await cached(c.env.CACHE, "seo:pillars", 3600, async () => (await c.env.DB
      .prepare("SELECT slug, title, excerpt FROM articles WHERE status='published' AND is_pillar=1 ORDER BY updated_at DESC LIMIT 12")
      .all<{ slug: string; title: string; excerpt: string }>()).results);
  } catch { /* D1 lỗi vẫn trả trang, chỉ thiếu danh sách bài */ }
  const site = { "@type": "Organization", name: SITE_NAME, url: c.env.SITE_URL };
  const ld = page.type === "WebSite"
    ? { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url, inLanguage: "vi", description: page.description,
        publisher: site, author: { "@type": "Person", name: "Duy Vo", url: "https://www.youtube.com/@quocduy2401" } }
    : { "@context": "https://schema.org", "@type": page.type, name: page.h1, url, inLanguage: "vi", description: page.description, isPartOf: site };
  const head = `<meta name="description" content="${esc(page.description)}"><link rel="canonical" href="${url}">${path === "/" ? `<link rel="preload" as="image" href="/media/img/bo3-thuc-te.jpg" fetchpriority="high">` : ""}
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE_NAME}"><meta property="og:locale" content="vi_VN">
<meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${esc(page.description)}">
<meta property="og:image" content="${image}"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>${path === "/" ? `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }).replace(/</g, "\\u003c")}</script>` : ""}`;
  const list = pillars.length
    ? `<ul>${pillars.map((p) => `<li><a href="/bai-viet/${esc(p.slug)}">${esc(p.title)}</a>: ${esc(p.excerpt)}</li>`).join("")}</ul>` : "";
  const faq = path === "/" ? `<h2>Hỏi đáp nhanh</h2>${FAQ.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}` : "";
  const body = `<main class="ssr-article prose-bo3"><h1>${esc(page.h1)}</h1><p>${esc(page.intro)}</p>${list}${faq}</main>`;
  return new HTMLRewriter()
    .on('meta[name="description"]', { element: (el) => { el.remove(); } })
    .on("title", { element: (el) => { el.setInnerContent(page.title); } })
    .on("head", { element: (el) => { el.append(head, { html: true }); } })
    .on("div#root", { element: (el) => { el.setInnerContent(body, { html: true }); } })
    .transform(shell);
}
