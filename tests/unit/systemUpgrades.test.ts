import { describe, expect, it } from "vitest";
import { buildProtocolPlan } from "@shared/protocolPlanner";
import { auditArticleDraft } from "@shared/articleAudit";
import { createApp } from "../../src/worker/app";
import type { Env } from "../../src/worker/core/env";

const TEST_ADMIN_TOKEN = "b".repeat(40);

function makeEnvWithDb(opts?: {
  articles?: unknown[];
  videos?: unknown[];
  glossary?: unknown[];
  refs?: unknown[];
}) {
  const kvStore = new Map<string, string>();
  const runAll = async (sql: string) => {
    if (sql.includes("articles_fts")) return { results: opts?.articles ?? [] };
    if (sql.includes("FROM videos")) return { results: opts?.videos ?? [] };
    if (sql.includes("FROM glossary")) return { results: opts?.glossary ?? [] };
    if (sql.includes("FROM refs")) return { results: opts?.refs ?? [] };
    return { results: [] };
  };
  const env: Env = {
    DB: {
      prepare: (sql: string) => ({
        bind: () => ({
          first: async () => ({ n: 1 }),
          all: () => runAll(sql),
          run: async () => ({ success: true }),
        }),
        first: async () => ({ n: 1 }),
        all: () => runAll(sql),
      }),
    } as unknown as D1Database,
    CACHE: {
      get: async (k: string) => kvStore.get(k) ?? null,
      put: async (k: string, v: string) => {
        kvStore.set(k, v);
      },
      delete: async (k: string) => {
        kvStore.delete(k);
      },
    } as unknown as KVNamespace,
    MEDIA: {} as unknown as R2Bucket,
    ASSETS: {
      fetch: async () => new Response("<!doctype html><html><body><div id='root'></div></body></html>"),
    } as unknown as Fetcher,
    APP_ENV: "development",
    SITE_URL: "https://bo3dinhduong.duyvo.win",
    STORE_URL: "https://thucduongphuctho.net",
    EMBED_ALLOWED_ORIGINS: "https://thucduongphuctho.net",
    ADMIN_TOKEN: TEST_ADMIN_TOKEN,
    ADMIN_EMAILS: "quocduy240@gmail.com",
    YT_CHANNEL_ID: "UCtest",
    YT_AUTO_PUBLISH: "true",
    YT_KEYWORDS_TAO: "tảo",
    YT_KEYWORDS_CO: "cỏ",
    YT_KEYWORDS_GREENS: "greens",
    YT_BLOCK_NEAR_PRODUCT: "bệnh",
    GEMINI_MODEL: "gemini-flash-latest",
    WORKERS_AI_MODEL: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  };
  return { env, kvStore };
}

describe("Lập lịch Bộ 3 & Kiểm tra an toàn 60 giây (buildProtocolPlan)", () => {
  it("tạo lịch làm quen 7 ngày cho người mới và không bật cảnh báo bác sĩ khi không có yếu tố rủi ro", () => {
    const plan = buildProtocolPlan({
      experience: "new",
      routine: "busy-morning",
      products: ["greens", "co", "tao"],
      safetyFlags: [],
    });
    expect(plan.consultDoctorRequired).toBe(false);
    expect(plan.weekOneRamp.length).toBeGreaterThanOrEqual(3);
    expect(plan.dailySlots.length).toBeGreaterThanOrEqual(2);
    expect(plan.summaryText).toContain("Organic Greens");
  });

  it("bật consultDoctorRequired và liệt kê cảnh báo tương tác khi chọn thuốc chống đông / bệnh nền", () => {
    const plan = buildProtocolPlan({
      experience: "regular",
      routine: "home",
      products: ["greens", "tao"],
      safetyFlags: ["anticoagulant", "autoimmune"],
    });
    expect(plan.consultDoctorRequired).toBe(true);
    expect(plan.safetyAlerts).toHaveLength(2);
    expect(plan.safetyAlerts.some((a) => a.title.includes("chống đông"))).toBe(true);
    expect(plan.safetyAlerts.some((a) => a.title.includes("tự miễn"))).toBe(true);
  });
});

describe("Kiểm tra tuân thủ & SEO trước khi đăng (auditArticleDraft)", () => {
  it("chặn các tuyên bố chữa bệnh nhưng bỏ qua câu miễn trừ chuẩn", () => {
    const bad = auditArticleDraft({
      title: "Tảo giúp chữa khỏi bệnh tiểu đường nhanh chóng",
      excerpt: "Bài viết cam kết hiệu quả rõ rệt sau 7 ngày dùng tảo.",
      coverUrl: "/media/img/bo3-thuc-te.jpg",
      contentHtml: "<h2 id='a'>Mục 1</h2><p>Dùng đều giúp chữa dứt điểm.</p>",
      healthSensitive: false,
    });
    expect(bad.blockers.length).toBeGreaterThan(0);
    expect(bad.warnings.some((w) => w.id === "health-sensitive-flag")).toBe(true);

    const clean = auditArticleDraft({
      title: "Cách pha cỏ lúa mì non và Organic Greens dễ uống mỗi sáng",
      excerpt:
        "Hướng dẫn định lượng, nhiệt độ nước pha và lịch làm quen 7 ngày cho bộ 3 dinh dưỡng xanh từ tài liệu nhãn gốc và kinh nghiệm dùng thực tế.",
      coverUrl: "/diagrams/bo3-lich-uong-ngay.og.png",
      contentHtml:
        '<h2 id="pha">1. Cách pha</h2><p>Xem thêm <a href="/lap-lich">công cụ lập lịch</a>. Sản phẩm là thực phẩm bổ sung, không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.</p><img src="/media/img/bo3-thuc-te.jpg" alt="Bộ 3 thực tế" />',
      healthSensitive: false,
    });
    expect(clean.blockers).toHaveLength(0);
    expect(clean.warnings).toHaveLength(0);
    expect(clean.score).toBe(100);
  });
});

describe("Tìm kiếm 5-trong-1 (/api/search/unified) & Thống kê nhu cầu (/api/admin/insights)", () => {
  const app = createApp();

  it("trả về đủ 5 nhóm kết quả và ghi nhận từ khoá 0 kết quả vào /api/admin/insights", async () => {
    const { env } = makeEnvWithDb({
      articles: [{ slug: "spirulina-chlorella", title: "Tảo Spirulina Chlorella", topic: "tao", snippet: "Cẩm nang tảo" }],
      videos: [{ youtube_id: "vid12345678", title: "Cách uống tảo Spirulina buổi sáng", description: "Chia sẻ thực tế", topic: "tao", start_seconds: 0 }],
      glossary: [{ term: "Phycocyanin", definition: "Sắc tố xanh trong Spirulina" }],
      refs: [{ id: 1, topic: "tao", kind: "study", level: "kha-vung", year: 2024, authors: "Nguyen et al.", title: "Spirulina RCT 2024", venue: "PubMed", summary_vi: "Nghiên cứu về Spirulina", url: "https://pubmed.ncbi.nlm.nih.gov/123" }],
    });

    const hitRes = await app.request("/api/search/unified?q=spirulina", {}, env);
    expect(hitRes.status).toBe(200);
    const hitBody = (await hitRes.json()) as {
      articles: unknown[];
      videos: unknown[];
      glossary: unknown[];
      references: unknown[];
      diagrams: unknown[];
    };
    expect(hitBody.articles).toHaveLength(1);
    expect(hitBody.videos).toHaveLength(1);
    expect(hitBody.glossary).toHaveLength(1);
    expect(hitBody.references).toHaveLength(1);
    expect(Array.isArray(hitBody.diagrams)).toBe(true);

    // Tìm kiếm không có kết quả -> ghi nhận Search Gap
    const { env: emptyEnv } = makeEnvWithDb();
    const missRes = await app.request("/api/search/unified?q=uong+cung+ca+phe", {}, emptyEnv);
    expect(missRes.status).toBe(200);
    const missBody = (await missRes.json()) as {
      articles: unknown[];
      videos: unknown[];
      glossary: unknown[];
      references: unknown[];
      diagrams: unknown[];
    };
    expect(
      missBody.articles.length +
        missBody.videos.length +
        missBody.glossary.length +
        missBody.references.length +
        missBody.diagrams.length,
    ).toBe(0);

    // Gửi thêm sự kiện analytics page_view và planner_complete
    await app.request(
      "/api/events",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "page_view", path: "/lap-lich" }),
      },
      emptyEnv,
    );
    await app.request(
      "/api/events",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "planner_complete", path: "/lap-lich", label: "new:busy-morning:safe" }),
      },
      emptyEnv,
    );

    // Endpoint thống kê yêu cầu quyền admin
    const unauth = await app.request("/api/admin/insights", {}, emptyEnv);
    expect(unauth.status).toBe(401);

    const insRes = await app.request(
      "/api/admin/insights",
      { headers: { Authorization: `Bearer ${TEST_ADMIN_TOKEN}` } },
      emptyEnv,
    );
    expect(insRes.status).toBe(200);
    const insBody = (await insRes.json()) as {
      totals: { pageViews: number; plannerUses: number; searches: number };
      topPaths: { path: string; count: number }[];
      zeroResultSearches: { query: string; count: number }[];
    };
    expect(insBody.totals.pageViews).toBe(1);
    expect(insBody.totals.plannerUses).toBe(1);
    expect(insBody.totals.searches).toBe(1);
    expect(insBody.topPaths[0]).toEqual({ path: "/lap-lich", count: 1 });
    expect(insBody.zeroResultSearches[0]).toEqual({ query: "uong cung ca phe", count: 1 });
  });
});
