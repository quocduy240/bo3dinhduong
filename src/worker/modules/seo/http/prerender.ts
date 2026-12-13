import type { Context } from "hono";
import type { AppBindings } from "../../../core/env";
import { container } from "../../../container";
import { getArticle } from "../../articles/application/useCases";
import { cached } from "../../../core/http/cache";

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
    publisher: { "@type": "Organization", name: "Bộ 3 dinh dưỡng", url: c.env.SITE_URL },
  };
  const head = `<meta name="description" content="${esc(a.excerpt)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(a.title)}">
<meta property="og:description" content="${esc(a.excerpt)}"><meta property="og:image" content="${image}"><meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
  return new HTMLRewriter()
    .on("title", { element: (el) => { el.setInnerContent(`${a.title} | Bộ 3 dinh dưỡng`); } })
    .on("head", { element: (el) => { el.append(head, { html: true }); } })
    .on("div#root", { element: (el) => {
      el.setInnerContent(`<main class="ssr-article prose-bo3"><h1>${esc(a.title)}</h1>${a.contentHtml}</main>`, { html: true });
    } })
    .transform(shell);
}
