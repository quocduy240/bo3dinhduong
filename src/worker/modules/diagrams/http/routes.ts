import { Hono } from "hono";
import { z } from "zod";
import type { AppBindings } from "../../../core/env";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { container } from "../../../container";
import { AppError } from "../../../core/errors";
import { DIAGRAM_CACHE_CONTROL, SVG_SANDBOX_CSP } from "../domain/diagram";
import {
  generateArticleDiagram,
  getDiagramImageFile,
  listProjectDiagrams,
  listPublicProjectDiagrams,
  repairArticleDiagram,
} from "../application/useCases";

const GenerateBodySchema = z.object({
  sourceText: z.string().trim().min(15, "Vui lòng nhập ít nhất 15 ký tự để AI tạo sơ đồ.").max(6000),
  kind: z.enum(["auto", "flowchart", "sequence", "mindmap", "timeline"]).optional(),
  direction: z.enum(["TD", "LR"]).optional(),
  detail: z.enum(["compact", "normal", "detailed"]).optional(),
  language: z.string().trim().max(16).optional(),
});

const RepairBodySchema = z.object({
  code: z.string().trim().min(1, "Thiếu mã Mermaid cần sửa.").max(20000),
  error: z.string().trim().min(1, "Thiếu mô tả lỗi.").max(3000),
});

/** Proxy ảnh sơ đồ cùng tên miền (/diagrams/:slug.png | .svg | .og.png) qua Service Binding nội bộ MERMAID_SVC. */
export const diagramRoutes = new Hono<AppBindings>().get("/:file", async (c) => {
  const file = c.req.param("file") ?? "";
  const result = await getDiagramImageFile(
    container(c.env).diagrams,
    file,
    c.req.header("If-None-Match"),
  );

  if (result.kind === "invalid") {
    return c.json({ error: "Invalid diagram filename" }, 400, { "Cache-Control": "no-store" });
  }
  if (result.kind === "unavailable") {
    return c.json({ error: "Diagram service unavailable" }, 503, { "Cache-Control": "no-store" });
  }
  if (result.kind === "not_found") {
    return c.json({ error: "Diagram image not found" }, 404, { "Cache-Control": "public, max-age=60" });
  }

  const headers = new Headers();
  headers.set("Cache-Control", DIAGRAM_CACHE_CONTROL);
  headers.set("X-Content-Type-Options", "nosniff");
  if (result.etag) headers.set("ETag", result.etag);
  if (result.format === "svg") {
    headers.set("Content-Security-Policy", SVG_SANDBOX_CSP);
  }

  if (result.kind === "not_modified") {
    return new Response(null, { status: 304, headers });
  }

  headers.set("Content-Type", result.contentType);
  return new Response(result.bytes, { status: 200, headers });
});

/** API công khai trả danh sách sơ đồ & infographic thuộc dự án bo3dinhduong (cache nhẹ 120s). */
export const publicDiagramRoutes = new Hono<AppBindings>().get("/", async (c) => {
  const cacheKey = "diagrams:public:v2";
  try {
    const cachedRaw = await c.env.CACHE.get(cacheKey);
    if (cachedRaw) {
      return c.json(JSON.parse(cachedRaw), 200, {
        "Cache-Control": "public, max-age=120, stale-while-revalidate=600",
      });
    }
  } catch {
    /* bỏ qua lỗi cache */
  }

  const data = await listPublicProjectDiagrams(container(c.env).diagrams);
  if (data.serviceAvailable) {
    try {
      await c.env.CACHE.put(cacheKey, JSON.stringify(data), { expirationTtl: 120 });
    } catch {
      /* bỏ qua lỗi cache */
    }
  }
  return c.json(data, 200, {
    "Cache-Control": data.serviceAvailable
      ? "public, max-age=120, stale-while-revalidate=600"
      : "no-store",
  });
});

/** API quản trị sơ đồ: danh sách live + gọi AI vẽ/sửa sơ đồ qua MERMAID_SVC. */
export const adminDiagramRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => {
    const data = await listProjectDiagrams(container(c.env).diagrams);
    return c.json(data, 200, { "Cache-Control": "no-store" });
  })
  .post("/generate", rateLimit(20, "admin-diagram-ai"), async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = GenerateBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Dữ liệu yêu cầu vẽ sơ đồ không hợp lệ.");
    }
    const result = await generateArticleDiagram(container(c.env).diagrams, parsed.data);
    return c.json(result, 200, { "Cache-Control": "no-store" });
  })
  .post("/repair", rateLimit(20, "admin-diagram-ai"), async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = RepairBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Dữ liệu yêu cầu sửa sơ đồ không hợp lệ.");
    }
    const result = await repairArticleDiagram(container(c.env).diagrams, parsed.data.code, parsed.data.error);
    return c.json(result, 200, { "Cache-Control": "no-store" });
  });
