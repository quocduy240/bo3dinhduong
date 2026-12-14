import { Hono } from "hono";
import type { AppBindings } from "../../../core/env";
import { requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { container } from "../../../container";
import { DIAGRAM_CACHE_CONTROL, SVG_SANDBOX_CSP } from "../domain/diagram";
import { getDiagramImageFile, listProjectDiagrams } from "../application/useCases";

/** Proxy ảnh sơ đồ cùng tên miền (/diagrams/:slug.png | .svg) qua Service Binding nội bộ MERMAID_SVC. */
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

/** Danh sách sơ đồ thuộc dự án bo3dinhduong cho /admin (không lộ token của mermaidliveeditor). */
export const adminDiagramRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(60, "admin"), requireAdmin)
  .get("/", async (c) => {
    const data = await listProjectDiagrams(container(c.env).diagrams);
    return c.json(data, 200, { "Cache-Control": "no-store" });
  });
