import { SITE_NAME } from "@shared/brand";
import { TOPICS, type Topic } from "@shared/contracts";
import type { Context } from "hono";
import type { AppBindings } from "../../../core/env";
import { container } from "../../../container";
import { getArticle } from "../../articles/application/useCases";
import { cached, withEdgeCache } from "../../../core/http/cache";
import { FAQ } from "../../../../shared/faq";
import { expandDiagramShortcodes } from "@shared/diagramShortcode";

const SSR_CACHE_CONTROL = "public, max-age=60, s-maxage=300, stale-while-revalidate=3600";
const FONT_EARLY_HINTS =
  "</fonts/bvp-400-vietnamese.woff2>; rel=preload; as=font; type=\"font/woff2\"; crossorigin, </fonts/bvp-700-vietnamese.woff2>; rel=preload; as=font; type=\"font/woff2\"; crossorigin";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonLdTag = (obj: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;

export function buildArticleJsonLd(
  siteUrl: string,
  a: { slug: string; title: string; excerpt: string; updatedAt: string; topic: Topic; coverUrl?: string | null },
): Record<string, unknown>[] {
  const url = `${siteUrl}/bai-viet/${a.slug}`;
  const image = a.coverUrl ? new URL(a.coverUrl, siteUrl).toString() : `${siteUrl}/media/img/bo3-thuc-te.jpg`;
  const schemas: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.title,
      description: a.excerpt,
      image,
      url,
      inLanguage: "vi",
      dateModified: a.updatedAt,
      author: { "@type": "Person", name: "Duy Vo", url: "https://www.youtube.com/@quocduy2401" },
      publisher: { "@type": "Organization", name: SITE_NAME, url: siteUrl },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: TOPICS[a.topic] ?? "Kiến thức", item: `${siteUrl}/kien-thuc` },
        { "@type": "ListItem", position: 3, name: a.title, item: url },
      ],
    },
  ];
  if (a.slug === "huong-dan-dung-bo-3") {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: a.title,
      description: a.excerpt,
      inLanguage: "vi",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Làm quen tuần đầu với nửa liều",
          text: "Ngày 1–3 dùng 2 viên tảo và 1/2 muỗng bột xanh; tăng dần từ ngày 4–7 để hệ tiêu hoá thích nghi êm ái.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Pha ly xanh bằng nước mát hoặc ấm nhẹ dưới 40°C",
          text: "Lắc bột cỏ lúa mì non và Organic Greens trong 300–350 ml nước nguội để giữ nguyên enzyme và lợi khuẩn.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Uống sau bữa ăn 20–30 phút và cách thuốc tây ít nhất 2 giờ",
          text: "Uống đủ 1,5–2 lít nước lọc trong ngày và hỏi ý kiến bác sĩ nếu đang dùng thuốc kê đơn.",
        },
      ],
    });
  }
  return schemas;
}

export function buildVideoListJsonLd(
  siteUrl: string,
  videos: { youtubeId: string; title: string; publishedAt: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Video Duy Vo về Bộ 3 dinh dưỡng xanh",
    url: `${siteUrl}/video`,
    numberOfItems: videos.length,
    itemListElement: videos.map((v, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "VideoObject",
        name: v.title,
        description: `${v.title} — chia sẻ thực tế từ kênh YouTube Duy Vo.`,
        thumbnailUrl: `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
        uploadDate: v.publishedAt,
        embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`,
        contentUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`,
        url: `${siteUrl}/video?v=${v.youtubeId}`,
      },
    })),
  };
}

/**
 * SEO cho ứng dụng React: Worker dùng HTMLRewriter chèn sẵn tiêu đề, meta, JSON-LD và nội dung bài
 * vào index.html. Google và Zalo/Facebook đọc được ngay, người dùng thấy chữ trước khi JS tải xong.
 */
export async function prerenderArticle(c: Context<AppBindings>) {
  return withEdgeCache(c, { cacheControl: SSR_CACHE_CONTROL, suffix: "ssr" }, async () => {
    const slug = c.req.param("slug") ?? "";
    const shell = await c.env.ASSETS.fetch(new Request(new URL("/index.html", c.req.url)));
    let a;
    try {
      const { articles, videoQuery } = container(c.env);
      a = await cached(c.env.CACHE, `articles:one:${slug}`, 300, () => getArticle(articles, videoQuery, slug), c);
    } catch {
      return new Response(shell.body, { status: 404, headers: shell.headers });
    }
    const url = `${c.env.SITE_URL}/bai-viet/${a.slug}`;
    const image = a.coverUrl ? new URL(a.coverUrl, c.env.SITE_URL).toString() : `${c.env.SITE_URL}/media/img/bo3-thuc-te.jpg`;
    const schemas = buildArticleJsonLd(c.env.SITE_URL, a);
    const ogDims = image.endsWith(".og.png")
      ? `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`
      : "";
    const head = `<meta name="description" content="${esc(a.excerpt)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(a.title)}">
<meta property="og:description" content="${esc(a.excerpt)}"><meta property="og:image" content="${image}">${ogDims}<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
${schemas.map(jsonLdTag).join("")}`;
    const transformed = new HTMLRewriter()
      .on('meta[name="description"]', { element: (el) => { el.remove(); } })
      .on("title", { element: (el) => { el.setInnerContent(`${a.title} | ${SITE_NAME}`); } })
      .on("head", { element: (el) => { el.append(head, { html: true }); } })
      .on("div#root", { element: (el) => {
        el.setInnerContent(`<main class="ssr-article prose-bo3"><h1>${esc(a.title)}</h1>${expandDiagramShortcodes(a.contentHtml)}</main>`, { html: true });
      } })
      .transform(shell);
    const out = new Response(transformed.body, transformed);
    out.headers.set("Link", FONT_EARLY_HINTS);
    return out;
  });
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
  "/lap-lich": {
    title: "Lập lịch Bộ 3 dinh dưỡng & Kiểm tra an toàn 60 giây | Chăm sóc sức khoẻ chủ động",
    description: "Công cụ lập lịch làm quen 7 ngày, giờ uống sau bữa ăn cho tảo Spirulina Chlorella, cỏ lúa mì non và Organic Greens, kiểm tra lưu ý tương tác thuốc và tải thẻ lưu máy.",
    h1: "Lập lịch Bộ 3 & Kiểm tra an toàn 60 giây",
    intro: "Chọn 4 thông tin đơn giản để tạo lịch dùng tham khảo từng ngày và kiểm tra các lưu ý cần hỏi ý kiến bác sĩ trước khi dùng.",
    type: "WebPage",
  },
};

export async function prerenderStatic(c: Context<AppBindings>) {
  return withEdgeCache(c, { cacheControl: SSR_CACHE_CONTROL, suffix: "ssr" }, async () => {
    const path = new URL(c.req.url).pathname.replace(/\/$/, "") || "/";
    const page = STATIC_PAGES[path];
    const shell = await c.env.ASSETS.fetch(new Request(new URL("/index.html", c.req.url)));
    if (!page) return shell;
    const url = `${c.env.SITE_URL}${path === "/" ? "/" : path}`;
    const image = `${c.env.SITE_URL}/media/img/bo3-thuc-te.jpg`;
    let pillars: { slug: string; title: string; excerpt: string }[] = [];
    try {
      pillars = await cached(
        c.env.CACHE,
        "seo:pillars",
        3600,
        async () =>
          (
            await c.env.DB.prepare(
              "SELECT slug, title, excerpt FROM articles WHERE status='published' AND is_pillar=1 ORDER BY updated_at DESC LIMIT 12",
            ).all<{ slug: string; title: string; excerpt: string }>()
          ).results,
        c,
      );
    } catch { /* D1 lỗi vẫn trả trang, chỉ thiếu danh sách bài */ }

    let videoSchemaTag = "";
    if (path === "/video") {
      try {
        const vids = await cached(
          c.env.CACHE,
          "seo:videos",
          3600,
          async () =>
            (
              await c.env.DB.prepare(
                "SELECT youtube_id as youtubeId, title, published_at as publishedAt FROM videos WHERE status='published' ORDER BY pinned DESC, published_at DESC LIMIT 20",
              ).all<{ youtubeId: string; title: string; publishedAt: string }>()
            ).results,
          c,
        );
        if (vids.length > 0) {
          videoSchemaTag = jsonLdTag(buildVideoListJsonLd(c.env.SITE_URL, vids));
        }
      } catch { /* D1 lỗi vẫn trả trang */ }
    }

    const site = { "@type": "Organization", name: SITE_NAME, url: c.env.SITE_URL };
    const ld = page.type === "WebSite"
      ? { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url, inLanguage: "vi", description: page.description,
          publisher: site, author: { "@type": "Person", name: "Duy Vo", url: "https://www.youtube.com/@quocduy2401" } }
      : { "@context": "https://schema.org", "@type": page.type, name: page.h1, url, inLanguage: "vi", description: page.description, isPartOf: site };
    const faqSchemaTag = path === "/" ? jsonLdTag({
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    }) : "";
    const head = `<meta name="description" content="${esc(page.description)}"><link rel="canonical" href="${url}">${path === "/" ? `<link rel="preload" as="image" href="/media/img/bo3-thuc-te.jpg" fetchpriority="high">` : ""}
<meta property="og:type" content="website"><meta property="og:site_name" content="${SITE_NAME}"><meta property="og:locale" content="vi_VN">
<meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${esc(page.description)}">
<meta property="og:image" content="${image}"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary_large_image">
${jsonLdTag(ld)}${faqSchemaTag}${videoSchemaTag}`;
    const list = pillars.length
      ? `<ul>${pillars.map((p) => `<li><a href="/bai-viet/${esc(p.slug)}">${esc(p.title)}</a>: ${esc(p.excerpt)}</li>`).join("")}</ul>` : "";
    const faq = path === "/" ? `<h2>Hỏi đáp nhanh</h2>${FAQ.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}` : "";
    const body = `<main class="ssr-article prose-bo3"><h1>${esc(page.h1)}</h1><p>${esc(page.intro)}</p>${list}${faq}</main>`;
    const transformed = new HTMLRewriter()
      .on('meta[name="description"]', { element: (el) => { el.remove(); } })
      .on("title", { element: (el) => { el.setInnerContent(page.title); } })
      .on("head", { element: (el) => { el.append(head, { html: true }); } })
      .on("div#root", { element: (el) => { el.setInnerContent(body, { html: true }); } })
      .transform(shell);
    const out = new Response(transformed.body, transformed);
    out.headers.set(
      "Link",
      path === "/"
        ? `${FONT_EARLY_HINTS}, </media/img/bo3-thuc-te.jpg>; rel=preload; as=image`
        : FONT_EARLY_HINTS,
    );
    return out;
  });
}
