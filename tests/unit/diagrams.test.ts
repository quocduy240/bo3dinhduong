import { describe, expect, it, vi } from "vitest";
import {
  buildDiagramShortcode,
  expandDiagramShortcodes,
  isValidDiagramSlug,
} from "@shared/diagramShortcode";
import {
  MERMAID_EDITOR_BASE,
  MERMAID_PROJECT_KEY,
  buildMermaidEditorUrl,
  type MermaidServiceRpc,
} from "@shared/mermaidRpc";
import {
  DIAGRAM_CACHE_CONTROL,
  SVG_SANDBOX_CSP,
  etagMatches,
  parseDiagramFile,
} from "../../src/worker/modules/diagrams/domain/diagram";
import { createApp } from "../../src/worker/app";
import type { Env } from "../../src/worker/core/env";

const TEST_ADMIN_TOKEN = "a".repeat(40);

function makeEnv(mermaidSvc?: MermaidServiceRpc): Env {
  const kvStore = new Map<string, string>();
  return {
    DB: {
      prepare: () => ({
        bind: () => ({
          first: async () => ({ n: 1 }),
          all: async () => ({ results: [] }),
          run: async () => ({ success: true }),
        }),
        first: async () => ({ n: 1 }),
        all: async () => ({ results: [] }),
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
      fetch: async () =>
        new Response(
          '<!doctype html><html><head><title>Test</title></head><body><div id="root"></div></body></html>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    } as unknown as Fetcher,
    MERMAID_SVC: mermaidSvc,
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
}

describe("diagram shortcode & domain validation", () => {
  it("expands valid [diagram ...] shortcode and unwraps surrounding <p>", () => {
    const html =
      '<p>Đoạn mở đầu</p><p>[diagram slug="bo3-lich-uong-ngay" caption="Lịch dùng Bộ 3 dinh dưỡng xanh trong ngày"]</p><p>Đoạn kết</p>';
    const out = expandDiagramShortcodes(html);
    expect(out).not.toContain("<p><figure");
    expect(out).toContain('<figure class="bo3-diagram"');
    expect(out).toContain('data-diagram-slug="bo3-lich-uong-ngay"');
    expect(out).toContain('src="/diagrams/bo3-lich-uong-ngay.png"');
    expect(out).toContain('loading="lazy" decoding="async"');
    expect(out).toContain("<figcaption>Lịch dùng Bộ 3 dinh dưỡng xanh trong ngày</figcaption>");
  });

  it("supports HTML-encoded quotes, custom alt and svg format, and escapes XSS safely", () => {
    const html =
      '<p>[diagram slug=&quot;so-do-1&quot; format=&quot;svg&quot; alt=&quot;Sơ đồ &lt;b&gt;A&lt;/b&gt;&quot; caption=&quot;Chú thích &lt;script&gt;alert(1)&lt;/script&gt;&quot;]</p>';
    const out = expandDiagramShortcodes(html);
    expect(out).toContain('src="/diagrams/so-do-1.svg"');
    expect(out).toContain('data-diagram-format="svg"');
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("rejects invalid slugs and leaves malicious shortcodes unexpanded", () => {
    expect(isValidDiagramSlug("bo3-lich-uong-ngay")).toBe(true);
    expect(isValidDiagramSlug("../etc/passwd")).toBe(false);
    expect(isValidDiagramSlug("UPPER")).toBe(false);
    const bad = '<p>[diagram slug="../evil" caption="bad"]</p>';
    expect(expandDiagramShortcodes(bad)).toBe(bad);
  });

  it("builds canonical shortcode and mermaid.duyvo.win #base64 editor URL with Vietnamese UTF-8", () => {
    expect(buildDiagramShortcode("bo3-lich", 'Lịch "sáng"')).toBe(
      `[diagram slug="bo3-lich" caption="Lịch 'sáng'"]`,
    );

    const code = "flowchart TD\n  A[Buổi sáng: Organic Greens] --> B[Cỏ lúa mì non]";
    const url = buildMermaidEditorUrl(code);
    expect(url.startsWith(`${MERMAID_EDITOR_BASE}/#base64:`)).toBe(true);
    const rawB64 = url.slice(`${MERMAID_EDITOR_BASE}/#base64:`.length).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(rawB64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { code: string; panZoom: boolean };
    expect(parsed.code).toBe(code);
    expect(parsed.panZoom).toBe(true);
  });

  it("parses :file strictly including .og.png and matches ETags including weak W/ tags", () => {
    expect(parseDiagramFile("bo3-lich-uong-ngay.png")).toEqual({
      slug: "bo3-lich-uong-ngay",
      format: "png",
    });
    expect(parseDiagramFile("bo3-lich.svg")).toEqual({ slug: "bo3-lich", format: "svg" });
    expect(parseDiagramFile("bo3-lich-uong-ngay.og.png")).toEqual({
      slug: "bo3-lich-uong-ngay",
      format: "og",
    });
    expect(parseDiagramFile("BadCase.png")).toBeNull();
    expect(parseDiagramFile("bo3-lich.webp")).toBeNull();
    expect(parseDiagramFile("../secret.png")).toBeNull();

    expect(etagMatches('"v1"', '"v1"')).toBe(true);
    expect(etagMatches('W/"v1"', '"v1"')).toBe(true);
    expect(etagMatches('"v0", "v1"', '"v1"')).toBe(true);
    expect(etagMatches('"v2"', '"v1"')).toBe(false);
  });
});

describe("HTTP routes: /diagrams/:file, /api/diagrams & /api/admin/diagrams", () => {
  const app = createApp();

  it("returns 400 on invalid diagram filenames", async () => {
    const res1 = await app.request("/diagrams/INVALID_SLUG.png", {}, makeEnv());
    expect(res1.status).toBe(400);
    const res2 = await app.request("/diagrams/bo3-lich.webp", {}, makeEnv());
    expect(res2.status).toBe(400);
  });

  it("gracefully returns 503 when MERMAID_SVC is undefined in local single-worker dev", async () => {
    const res = await app.request("/diagrams/bo3-lich-uong-ngay.png", {}, makeEnv(undefined));
    expect(res.status).toBe(503);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("returns 404 when diagram is not found in MERMAID_SVC", async () => {
    const svc: MermaidServiceRpc = {
      listDiagrams: vi.fn(async () => []),
      getDiagramImage: vi.fn(async () => ({ found: false })),
    };
    const res = await app.request("/diagrams/khong-ton-tai.png", {}, makeEnv(svc));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Diagram image not found" });
  });

  it("proxies PNG with cache headers, ETag, nosniff, and supports 304 Not Modified", async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71]).buffer;
    const svc: MermaidServiceRpc = {
      listDiagrams: vi.fn(async () => []),
      getDiagramImage: vi.fn(async () => ({
        found: true,
        contentType: "image/png",
        bytes: pngBytes,
        etag: '"etag-png-1"',
      })),
    };
    const res = await app.request("/diagrams/bo3-lich-uong-ngay.png", {}, makeEnv(svc));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Cache-Control")).toBe(DIAGRAM_CACHE_CONTROL);
    expect(res.headers.get("ETag")).toBe('"etag-png-1"');
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([137, 80, 78, 71]));

    const res304 = await app.request(
      "/diagrams/bo3-lich-uong-ngay.png",
      { headers: { "If-None-Match": '"etag-png-1"' } },
      makeEnv(svc),
    );
    expect(res304.status).toBe(304);
    expect(res304.headers.get("ETag")).toBe('"etag-png-1"');
  });

  it("enforces strict SVG sandbox CSP without being overwritten by securityHeaders", async () => {
    const svgEncoded = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    const svgBytes = svgEncoded.buffer.slice(
      svgEncoded.byteOffset,
      svgEncoded.byteOffset + svgEncoded.byteLength,
    ) as ArrayBuffer;
    const svc: MermaidServiceRpc = {
      listDiagrams: vi.fn(async () => []),
      getDiagramImage: vi.fn(async () => ({
        found: true,
        contentType: "image/svg+xml",
        bytes: svgBytes,
        etag: '"etag-svg-1"',
      })),
    };
    const res = await app.request("/diagrams/bo3-lich-uong-ngay.svg", {}, makeEnv(svc));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Security-Policy")).toBe(SVG_SANDBOX_CSP);
  });

  it("coerces unsafe upstream Content-Type to the validated format MIME type", async () => {
    const svc: MermaidServiceRpc = {
      listDiagrams: vi.fn(async () => []),
      getDiagramImage: vi.fn(async () => ({
        found: true,
        contentType: "text/html",
        bytes: new Uint8Array([1, 2, 3]).buffer,
        etag: '"etag-bad-mime"',
      })),
    };
    const res = await app.request("/diagrams/bo3-safe.png", {}, makeEnv(svc));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
  });

  it("syncs exact Mermaid-Live_Editor RPC shape (projectKey, version, numeric updatedAt, infographic detection) on /api/admin/diagrams & /api/diagrams", async () => {
    const unauth = await app.request("/api/admin/diagrams", {}, makeEnv());
    expect(unauth.status).toBe(401);

    const updatedMs = Date.UTC(2026, 11, 14, 12, 0, 0);
    const listDiagrams = vi.fn(async () => [
      {
        slug: "bo3-lich-uong-ngay",
        title: "Lịch dùng Bộ 3 trong ngày",
        projectKey: MERMAID_PROJECT_KEY,
        diagramType: "flowchart",
        rough: false,
        version: 3,
        updatedAt: updatedMs,
        hasPng: true,
        hasSvg: true,
      },
      {
        slug: "bo3-infographic-tao",
        title: "Infographic Spirulina vs Chlorella",
        projectKey: MERMAID_PROJECT_KEY,
        diagramType: "infographic",
        rough: false,
        version: 2,
        updatedAt: updatedMs + 60_000,
        hasPng: true,
        hasSvg: false,
      },
    ]);
    const svc: MermaidServiceRpc = {
      listDiagrams,
      getDiagramImage: vi.fn(async () => ({ found: false })),
    };

    const ok = await app.request(
      "/api/admin/diagrams",
      { headers: { Authorization: `Bearer ${TEST_ADMIN_TOKEN}` } },
      makeEnv(svc),
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(listDiagrams).toHaveBeenCalledWith(MERMAID_PROJECT_KEY);
    const adminBody = (await ok.json()) as { serviceAvailable: boolean; diagrams: Record<string, unknown>[] };
    expect(adminBody.serviceAvailable).toBe(true);
    // Mới nhất lên đầu
    expect(adminBody.diagrams[0]).toEqual({
      slug: "bo3-infographic-tao",
      title: "Infographic Spirulina vs Chlorella",
      projectKey: MERMAID_PROJECT_KEY,
      diagramType: "infographic",
      engine: "infographic",
      rough: false,
      version: 2,
      updatedAt: new Date(updatedMs + 60_000).toISOString(),
      hasPng: true,
      hasSvg: false,
      embedUrl: "/diagrams/bo3-infographic-tao.png",
      svgUrl: null,
      ogUrl: "/diagrams/bo3-infographic-tao.og.png",
      editUrl: "https://mermaid.duyvo.win/s/bo3-infographic-tao",
    });
    expect(adminBody.diagrams[1]).toMatchObject({
      slug: "bo3-lich-uong-ngay",
      engine: "mermaid",
      svgUrl: "/diagrams/bo3-lich-uong-ngay.svg",
      ogUrl: "/diagrams/bo3-lich-uong-ngay.og.png",
    });

    // Public catalog endpoint omits editUrl and caches nicely
    const pub = await app.request("/api/diagrams", {}, makeEnv(svc));
    expect(pub.status).toBe(200);
    const pubBody = (await pub.json()) as { serviceAvailable: boolean; diagrams: Record<string, unknown>[] };
    expect(pubBody.serviceAvailable).toBe(true);
    expect(pubBody.diagrams).toHaveLength(2);
    expect("editUrl" in pubBody.diagrams[0]!).toBe(false);
  });

  it("calls MERMAID_SVC.generateDiagram & repairDiagram via protected admin endpoints", async () => {
    const generateDiagram = vi.fn(async () => ({
      code: "flowchart TD\n  A[Sáng: Greens] --> B[Trưa: Cỏ lúa mì]",
    }));
    const repairDiagram = vi.fn(async () => ({
      code: "flowchart LR\n  A[Sáng] --> B[Trưa]",
    }));
    const svc: MermaidServiceRpc = {
      listDiagrams: vi.fn(async () => []),
      getDiagramImage: vi.fn(async () => ({ found: false })),
      generateDiagram,
      repairDiagram,
    };

    const unauth = await app.request(
      "/api/admin/diagrams/generate",
      { method: "POST", body: JSON.stringify({ sourceText: "Lịch uống bộ 3 mỗi sáng và trưa." }) },
      makeEnv(svc),
    );
    expect(unauth.status).toBe(401);

    const genRes = await app.request(
      "/api/admin/diagrams/generate",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${TEST_ADMIN_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sourceText: "Hướng dẫn lịch uống Bộ 3 dinh dưỡng xanh sáng trưa chiều cho người mới.",
          kind: "flowchart",
          direction: "TD",
          detail: "normal",
        }),
      },
      makeEnv(svc),
    );
    expect(genRes.status).toBe(200);
    expect(generateDiagram).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "flowchart", direction: "TD", language: "vi", detail: "normal" }),
      MERMAID_PROJECT_KEY,
    );
    const genJson = (await genRes.json()) as { code: string; editorUrl: string };
    expect(genJson.code).toContain("flowchart TD");
    expect(genJson.editorUrl.startsWith(`${MERMAID_EDITOR_BASE}/#base64:`)).toBe(true);

    const repRes = await app.request(
      "/api/admin/diagrams/repair",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${TEST_ADMIN_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: "flowchart TD\n A -> B", error: "Đổi sang hướng ngang" }),
      },
      makeEnv(svc),
    );
    expect(repRes.status).toBe(200);
    expect(repairDiagram).toHaveBeenCalledWith("flowchart TD\n A -> B", "Đổi sang hướng ngang", MERMAID_PROJECT_KEY);
  });

  it("returns empty diagrams gracefully on /api/diagrams & /api/admin/diagrams when MERMAID_SVC is undefined", async () => {
    const pub = await app.request("/api/diagrams", {}, makeEnv(undefined));
    expect(pub.status).toBe(200);
    expect(await pub.json()).toEqual({ diagrams: [], serviceAvailable: false });

    const res = await app.request(
      "/api/admin/diagrams",
      { headers: { Authorization: `Bearer ${TEST_ADMIN_TOKEN}` } },
      makeEnv(undefined),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ diagrams: [], serviceAvailable: false });
  });

  it("keeps strict img-src 'self' data: https://i.ytimg.com CSP on non-diagram routes and /api/health stays 200 OK", async () => {
    const res = await app.request("/trang-mau", {}, makeEnv());
    expect(res.status).toBe(200);
    const csp = res.headers.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("img-src 'self' data: https://i.ytimg.com");
    expect(csp).toContain("connect-src 'self'");
    expect(res.headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");

    const health = await app.request("/api/health", {}, makeEnv());
    expect(health.status).toBe(200);
    const healthJson = (await health.json()) as { ok: boolean; mermaidBinding: boolean };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.mermaidBinding).toBe(false);
  });

  it("relaxes inline script & framing headers only on Vite dev / AI Studio preview while keeping production strict", async () => {
    const prod = await app.request("https://bo3dinhduong.duyvo.win/trang-mau", {}, makeEnv());
    expect(prod.headers.get("Content-Security-Policy")).toContain("script-src 'self';");
    expect(prod.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(prod.headers.get("X-Frame-Options")).toBe("DENY");

    const preview = await app.request("https://ais-dev-demo.run.app/trang-mau", {}, makeEnv());
    const previewCsp = preview.headers.get("Content-Security-Policy") ?? "";
    expect(previewCsp).toContain("script-src 'self' 'unsafe-inline'");
    expect(previewCsp).not.toContain("frame-ancestors 'none'");
    expect(preview.headers.get("X-Frame-Options")).toBeNull();

    const localVite = await app.request("http://127.0.0.1:3000/trang-mau", {}, makeEnv());
    const localCsp = localVite.headers.get("Content-Security-Policy") ?? "";
    expect(localCsp).toContain("script-src 'self' 'unsafe-inline'");
    expect(localCsp).not.toContain("upgrade-insecure-requests");
    expect(localVite.headers.get("X-Frame-Options")).toBeNull();
  });

  it("provides all 5 canonical Bo3 core diagram presets with rough: true starter URLs", async () => {
    const { BO3_CORE_DIAGRAM_PRESETS, buildPresetEditorUrl } = await import("@shared/bo3DiagramPresets");
    expect(BO3_CORE_DIAGRAM_PRESETS.map((p) => p.slug)).toEqual([
      "bo3-ban-do-bo-tro",
      "bo3-lich-uong-ngay",
      "bo3-spirulina-vs-chlorella",
      "bo3-quy-trinh-co-lua-mi",
      "bo3-39-thuc-vat-loi-khuan",
    ]);
    for (const preset of BO3_CORE_DIAGRAM_PRESETS) {
      expect(isValidDiagramSlug(preset.slug)).toBe(true);
      const url = buildPresetEditorUrl(preset);
      expect(url.startsWith(`${MERMAID_EDITOR_BASE}/#base64:`)).toBe(true);
      const rawB64 = url.slice(`${MERMAID_EDITOR_BASE}/#base64:`.length).replace(/-/g, "+").replace(/_/g, "/");
      const bytes = Uint8Array.from(atob(rawB64), (c) => c.charCodeAt(0));
      const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { code: string; rough: boolean };
      expect(parsed.rough).toBe(true);
      expect(parsed.code).toContain(preset.starterMermaid.split("\n")[0]!);
    }
  });

  it("generates and repairs Vietnamese Mermaid diagrams gracefully even when MERMAID_SVC is undefined", async () => {
    const genRes = await app.request(
      "/api/admin/diagrams/generate",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${TEST_ADMIN_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sourceText: "Lịch dùng Bộ 3 xanh\nSau bữa sáng: uống ly xanh 350 ml và tảo\nSau bữa trưa: uống tảo lần hai với nước ấm",
          kind: "flowchart",
          direction: "TD",
          detail: "compact",
        }),
      },
      makeEnv(undefined),
    );
    expect(genRes.status).toBe(200);
    const genBody = (await genRes.json()) as { code: string; editorUrl: string; provider?: string };
    expect(genBody.code).toContain("flowchart TD");
    expect(genBody.editorUrl.startsWith(`${MERMAID_EDITOR_BASE}/#base64:`)).toBe(true);
    expect(genBody.provider).toBe("local_template");

    const repRes = await app.request(
      "/api/admin/diagrams/repair",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${TEST_ADMIN_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: "flowchart TD\n  A[Sáng] -> B[Trưa]",
          error: "Đổi sang hướng ngang",
        }),
      },
      makeEnv(undefined),
    );
    expect(repRes.status).toBe(200);
    const repBody = (await repRes.json()) as { code: string; provider?: string };
    expect(repBody.code).toContain("flowchart LR");
    expect(repBody.code).toContain("A[Sáng] --> B[Trưa]");
    expect(repBody.provider).toBe("local_template");
  });
});
