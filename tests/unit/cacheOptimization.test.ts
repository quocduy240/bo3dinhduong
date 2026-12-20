import { describe, expect, it, vi } from "vitest";
import { cached, etagHit, weakEtag } from "../../src/worker/core/http/cache";
import { createApp } from "../../src/worker/app";
import type { Env } from "../../src/worker/core/env";

function makeTestEnv(options?: { r2Etag?: string; r2BodyCancel?: () => void }) {
  const kvStore = new Map<string, string>();
  const dbQueries: string[] = [];

  const env: Env = {
    DB: {
      prepare: (sql: string) => {
        dbQueries.push(sql);
        const makeExec = () => ({
          first: async () => ({ n: 1 }),
          all: async () => ({
            results: sql.includes("glossary")
              ? [{ term: "Spirulina", slug: "spirulina", short_def: "Tảo xoắn", topic: "tao" }]
              : sql.includes("references_list")
                ? [{ id: 1, title: "PubMed Study", authors: "Nguyen", year: 2025, journal: "Nutrients", url: "https://pubmed.ncbi.nlm.nih.gov/1", topic: "tao", note: "" }]
                : [],
          }),
          run: async () => ({ success: true }),
        });
        return {
          ...makeExec(),
          bind: () => makeExec(),
        };
      },
    } as unknown as D1Database,
    CACHE: {
      get: async (k: string, type?: string) => {
        const raw = kvStore.get(k);
        if (raw === undefined) return null;
        return type === "json" ? JSON.parse(raw) : raw;
      },
      put: async (k: string, v: string) => {
        kvStore.set(k, v);
      },
      delete: async (k: string) => {
        kvStore.delete(k);
      },
      list: async () => ({ keys: [], list_complete: true }),
    } as unknown as KVNamespace,
    MEDIA: {
      get: async (key: string) => {
        if (key !== "demo.webp") return null;
        return {
          httpEtag: options?.r2Etag ?? '"r2-demo-v1"',
          httpMetadata: { contentType: "image/webp" },
          body: {
            cancel: async () => {
              options?.r2BodyCancel?.();
            },
          },
          writeHttpMetadata: (h: Headers) => h.set("Content-Type", "image/webp"),
        };
      },
    } as unknown as R2Bucket,
    ASSETS: {
      fetch: async () =>
        new Response("<!doctype html><html><head><title>Bo3</title></head><body><div id='root'></div></body></html>", {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
    } as unknown as Fetcher,
    APP_ENV: "production",
    SITE_URL: "https://bo3dinhduong.duyvo.win",
    STORE_URL: "https://thucduongphuctho.net",
    EMBED_ALLOWED_ORIGINS: "https://thucduongphuctho.net",
    ADMIN_TOKEN: "a".repeat(40),
    ADMIN_EMAILS: "admin@bo3.test",
    YT_CHANNEL_ID: "REPLACE",
    YT_AUTO_PUBLISH: "false",
    YT_KEYWORDS_TAO: "tảo",
    YT_KEYWORDS_CO: "cỏ lúa mì",
    YT_KEYWORDS_GREENS: "siêu thực phẩm",
    YT_BLOCK_NEAR_PRODUCT: "bệnh",
    GEMINI_MODEL: "gemini-2.5-flash",
    WORKERS_AI_MODEL: "@cf/meta/llama-3.1-8b-instruct",
  };

  return { env, kvStore, dbQueries };
}

describe("Cloudflare cache & optimization layer", () => {
  it("gộp request song song (request coalescing) khi nhiều yêu cầu cùng miss KV", async () => {
    const { env } = makeTestEnv();
    let calls = 0;
    const loader = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 15));
      return { ok: true, n: calls };
    };

    const [a, b, c] = await Promise.all([
      cached(env.CACHE, "coalesce:test", 120, loader),
      cached(env.CACHE, "coalesce:test", 120, loader),
      cached(env.CACHE, "coalesce:test", 120, loader),
    ]);

    expect(calls).toBe(1);
    expect(a).toEqual({ ok: true, n: 1 });
    expect(b).toEqual(a);
    expect(c).toEqual(a);
  });

  it("weakEtag và etagHit so khớp đúng chuẩn HTTP ETag", () => {
    const tag = weakEtag('{"hello":"bo3"}');
    expect(tag.startsWith('W/"')).toBe(true);
    expect(etagHit(tag, tag)).toBe(true);
    expect(etagHit(tag.replace(/^W\//, ""), tag)).toBe(true);
    expect(etagHit(`"other", ${tag}`, tag)).toBe(true);
    expect(etagHit("*", tag)).toBe(true);
    expect(etagHit('"mismatch"', tag)).toBe(false);
    expect(etagHit(undefined, tag)).toBe(false);
  });

  it("API công khai trả Cache-Control + ETag ở production và trả 304 khi If-None-Match khớp", async () => {
    const { env } = makeTestEnv();
    const app = createApp();

    const first = await app.request("https://bo3dinhduong.duyvo.win/api/glossary", undefined, env);
    expect(first.status).toBe(200);
    const cc = first.headers.get("Cache-Control") ?? "";
    expect(cc).toContain("public");
    expect(cc).toContain("s-maxage=");
    expect(cc).toContain("stale-while-revalidate=");
    const etag = first.headers.get("ETag");
    expect(etag).toBeTruthy();

    const second = await app.request(
      "https://bo3dinhduong.duyvo.win/api/glossary",
      { headers: { "If-None-Match": etag! } },
      env,
    );
    expect(second.status).toBe(304);
    expect(await second.text()).toBe("");
  });

  it("sitemap.xml hỗ trợ ETag + 304 Not Modified", async () => {
    const { env } = makeTestEnv();
    const app = createApp();

    const res1 = await app.request("https://bo3dinhduong.duyvo.win/sitemap.xml", undefined, env);
    expect(res1.status).toBe(200);
    const etag = res1.headers.get("ETag");
    expect(etag).toBeTruthy();
    expect(res1.headers.get("Cache-Control")).toContain("s-maxage=");

    const res2 = await app.request(
      "https://bo3dinhduong.duyvo.win/sitemap.xml",
      { headers: { "If-None-Match": etag! } },
      env,
    );
    expect(res2.status).toBe(304);
  });

  it("môi trường preview (*.run.app) và Vite dev (localhost:3000) luôn trả Cache-Control: no-store", async () => {
    const { env } = makeTestEnv();
    const app = createApp();

    const preview = await app.request("https://ais-dev-demo.run.app/api/glossary", undefined, env);
    expect(preview.status).toBe(200);
    expect(preview.headers.get("Cache-Control")).toBe("no-store");

    const localDev = await app.request("http://localhost:3000/api/references", undefined, env);
    expect(localDev.status).toBe(200);
    expect(localDev.headers.get("Cache-Control")).toBe("no-store");
  });

  it("R2 /media/:key trả 304 Not Modified và hủy stream khi If-None-Match khớp httpEtag", async () => {
    const cancelSpy = vi.fn();
    const { env } = makeTestEnv({ r2Etag: '"r2-demo-v1"', r2BodyCancel: cancelSpy });
    const app = createApp();

    const res = await app.request(
      "https://bo3dinhduong.duyvo.win/media/demo.webp",
      { headers: { "If-None-Match": '"r2-demo-v1"' } },
      env,
    );
    expect(res.status).toBe(304);
    expect(res.headers.get("ETag")).toBe('"r2-demo-v1"');
    expect(cancelSpy).toHaveBeenCalledTimes(1);
  });

  it("tìm kiếm hợp nhất lưu corpus vào KV (search:corpus:v1) để giảm truy vấn D1", async () => {
    const { env, kvStore, dbQueries } = makeTestEnv();
    const app = createApp();

    const r1 = await app.request("https://bo3dinhduong.duyvo.win/api/search/unified?q=spirulina", undefined, env);
    expect(r1.status).toBe(200);
    expect(kvStore.has("search:corpus:v1")).toBe(true);
    const firstQueryCount = dbQueries.length;

    const r2 = await app.request("https://bo3dinhduong.duyvo.win/api/search/unified?q=pubmed", undefined, env);
    expect(r2.status).toBe(200);
    // Lần 2 không còn truy vấn lại videos, glossary, references_list từ D1 nữa
    const secondPassQueries = dbQueries.slice(firstQueryCount);
    expect(secondPassQueries.some((q) => q.includes("glossary"))).toBe(false);
    expect(secondPassQueries.some((q) => q.includes("references_list"))).toBe(false);
  });
});
