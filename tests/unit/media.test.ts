import { describe, expect, it } from "vitest";
import {
  acceptsWebp,
  buildMediaCacheKey,
  parseMediaKey,
  webpSiblingKey,
} from "../../src/worker/modules/media/negotiation";
import { createApp } from "../../src/worker/app";
import type { Env } from "../../src/worker/core/env";

function makeMediaEnv(assetsMap: Record<string, { body: Uint8Array; type: string }>): Env {
  return {
    DB: {} as unknown as D1Database,
    CACHE: {
      get: async () => null,
      put: async () => undefined,
      delete: async () => undefined,
    } as unknown as KVNamespace,
    MEDIA: {
      get: async () => null,
    } as unknown as R2Bucket,
    ASSETS: {
      fetch: async (req: Request) => {
        const pathname = new URL(req.url).pathname;
        const hit = assetsMap[pathname];
        if (hit) {
          return new Response(hit.body.slice().buffer as ArrayBuffer, {
            status: 200,
            headers: { "Content-Type": hit.type },
          });
        }
        // Mô phỏng SPA fallback của Cloudflare Assets khi tệp tĩnh không tồn tại
        return new Response("<!doctype html><html></html>", {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      },
    } as unknown as Fetcher,
    APP_ENV: "development",
    SITE_URL: "https://bo3dinhduong.duyvo.win",
    STORE_URL: "https://thucduongphuctho.net",
    EMBED_ALLOWED_ORIGINS: "https://thucduongphuctho.net",
    ADMIN_TOKEN: "a".repeat(40),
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
}

describe("media negotiation helpers", () => {
  it("validates media keys and blocks traversal or unsupported extensions", () => {
    expect(parseMediaKey("img/bo3-thuc-te.jpg")).toBe("img/bo3-thuc-te.jpg");
    expect(parseMediaKey("img/lon/tao-mi-mau-moi-sau.webp")).toBe("img/lon/tao-mi-mau-moi-sau.webp");
    expect(parseMediaKey("../secret.jpg")).toBeNull();
    expect(parseMediaKey("img/test.html")).toBeNull();
    expect(parseMediaKey("")).toBeNull();
  });

  it("detects WebP Accept header and derives sibling .webp key", () => {
    expect(acceptsWebp("image/avif,image/webp,image/apng,*/*;q=0.8")).toBe(true);
    expect(acceptsWebp("image/jpeg,image/png")).toBe(false);
    expect(acceptsWebp(undefined)).toBe(false);

    expect(webpSiblingKey("img/bo3-thuc-te.jpg")).toBe("img/bo3-thuc-te.webp");
    expect(webpSiblingKey("img/photo.png")).toBe("img/photo.webp");
    expect(webpSiblingKey("img/photo.webp")).toBeNull();
    expect(webpSiblingKey("img/icon.svg")).toBeNull();
  });

  it("separates WebP and original Edge Cache keys cleanly", () => {
    const kWebp = buildMediaCacheKey("https://bo3dinhduong.duyvo.win/media/img/a.jpg", true);
    const kOrig = buildMediaCacheKey("https://bo3dinhduong.duyvo.win/media/img/a.jpg", false);
    expect(kWebp.url).not.toBe(kOrig.url);
    expect(kWebp.url).toContain("__fmt=webp");
    expect(kOrig.url).toContain("__fmt=orig");
  });
});

describe("HTTP route /media/* WebP negotiation & caching", () => {
  const app = createApp();
  const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46]);

  it("serves .webp sibling with Vary: Accept and Cache-Control when client accepts WebP", async () => {
    const env = makeMediaEnv({
      "/img/bo3-thuc-te.jpg": { body: jpgBytes, type: "image/jpeg" },
      "/img/bo3-thuc-te.webp": { body: webpBytes, type: "image/webp" },
    });
    const res = await app.request(
      "/media/img/bo3-thuc-te.jpg",
      { headers: { Accept: "image/avif,image/webp,*/*" } },
      env,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    expect(res.headers.get("Vary")).toBe("Accept");
    expect(res.headers.get("Cache-Control")).toContain("max-age=2592000");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(webpBytes);
  });

  it("falls back to JPEG when .webp sibling does not exist (SPA HTML fallback)", async () => {
    const env = makeMediaEnv({
      "/img/duy-vo-chan-dung.jpg": { body: jpgBytes, type: "image/jpeg" },
    });
    const res = await app.request(
      "/media/img/duy-vo-chan-dung.jpg",
      { headers: { Accept: "image/webp,*/*" } },
      env,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/jpeg");
    expect(res.headers.get("Vary")).toBe("Accept");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(jpgBytes);
  });

  it("serves original JPEG to crawlers without Accept: image/webp or when ?orig=1", async () => {
    const env = makeMediaEnv({
      "/img/bo3-thuc-te.jpg": { body: jpgBytes, type: "image/jpeg" },
      "/img/bo3-thuc-te.webp": { body: webpBytes, type: "image/webp" },
    });
    const botRes = await app.request(
      "/media/img/bo3-thuc-te.jpg",
      { headers: { Accept: "image/jpeg" } },
      env,
    );
    expect(botRes.status).toBe(200);
    expect(botRes.headers.get("Content-Type")).toBe("image/jpeg");

    const origRes = await app.request(
      "/media/img/bo3-thuc-te.jpg?orig=1",
      { headers: { Accept: "image/webp,*/*" } },
      env,
    );
    expect(origRes.status).toBe(200);
    expect(origRes.headers.get("Content-Type")).toBe("image/jpeg");
  });

  it("returns 404 instead of SPA HTML when requested image does not exist", async () => {
    const env = makeMediaEnv({});
    const res = await app.request(
      "/media/img/khong-co.jpg",
      { headers: { Accept: "image/webp,*/*" } },
      env,
    );
    expect(res.status).toBe(404);
  });

  it("auto-seeds library WebP illustrations into R2 on first request and serves from R2 afterwards", async () => {
    const r2Store = new Map<string, { bytes: Uint8Array; contentType: string }>();
    const env = makeMediaEnv({
      "/img/library/tao.webp": { body: webpBytes, type: "image/webp" },
    });
    env.MEDIA = {
      get: async (key: string) => {
        const hit = r2Store.get(key);
        if (!hit) return null;
        return {
          body: hit.bytes,
          httpEtag: '"r2-etag-1"',
          writeHttpMetadata: (h: Headers) => h.set("Content-Type", hit.contentType),
        };
      },
      head: async (key: string) => (r2Store.has(key) ? { key } : null),
      put: async (key: string, val: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string } }) => {
        r2Store.set(key, {
          bytes: new Uint8Array(val),
          contentType: opts?.httpMetadata?.contentType ?? "image/webp",
        });
      },
    } as unknown as R2Bucket;

    const firstRes = await app.request("/media/img/library/tao.webp", {}, env);
    expect(firstRes.status).toBe(200);
    expect(firstRes.headers.get("Content-Type")).toBe("image/webp");
    expect(firstRes.headers.get("Cache-Control")).toContain("immutable");
    // Cho microtask lưu R2 hoàn tất
    await new Promise((r) => setTimeout(r, 10));
    expect(r2Store.has("img/library/tao.webp")).toBe(true);

    // Lần 2 phục vụ thẳng từ R2 kèm ETag của R2
    const secondRes = await app.request("/media/img/library/tao.webp", {}, env);
    expect(secondRes.status).toBe(200);
    expect(secondRes.headers.get("ETag")).toBe('"r2-etag-1"');
  });

  it("syncs library illustrations into R2 via POST /api/admin/media/sync-library", async () => {
    const r2Store = new Map<string, Uint8Array>();
    const env = makeMediaEnv({
      "/img/library/hero.webp": { body: webpBytes, type: "image/webp" },
      "/img/library/tao.webp": { body: webpBytes, type: "image/webp" },
      "/img/library/co.webp": { body: webpBytes, type: "image/webp" },
      "/img/library/greens.webp": { body: webpBytes, type: "image/webp" },
      "/img/library/loi-song.webp": { body: webpBytes, type: "image/webp" },
    });
    env.MEDIA = {
      get: async () => null,
      head: async (key: string) => (r2Store.has(key) ? { key } : null),
      put: async (key: string, val: ArrayBuffer) => {
        r2Store.set(key, new Uint8Array(val));
      },
    } as unknown as R2Bucket;

    const res = await app.request(
      "/api/admin/media/sync-library",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      },
      env,
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { synced: string[]; skipped: string[]; total: number };
    expect(json.total).toBe(5);
    expect(json.synced.length).toBe(5);
    expect(r2Store.size).toBe(5);
  });
});
