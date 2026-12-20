import { Hono } from "hono";
import { z } from "zod";
import type { EvidenceLevel, Topic } from "@shared/contracts";
import type { AppBindings } from "../../../core/env";
import { AppError } from "../../../core/errors";
import { adminIdentity, requireAdmin } from "../../../core/http/auth";
import { rateLimit } from "../../../core/http/rateLimit";
import { invalidatePrefix } from "../../../core/http/cache";
import { container } from "../../../container";
import { collectStudies } from "../application/collectStudies";
import { checkCompliance } from "../domain/compliance";
import { classifyEvidence } from "../domain/evidence";
import { extractPmid } from "../infrastructure/pubmedSource";

const TOPICS_ENUM = z.enum(["tao", "co", "greens", "bo3", "khoa-hoc", "chat-luong", "loi-song"]);
const LEVELS_ENUM = z.enum(["kha-vung", "trung-binh", "han-che", "rat-han-che", "quan-diem"]);

const decisionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  summaryVi: z.string().trim().min(20, "Tóm tắt cần tối thiểu 20 ký tự").max(600).optional(),
  updateParagraphVi: z.string().trim().min(20, "Đoạn cập nhật cần tối thiểu 20 ký tự").max(900).optional(),
  relatedArticleSlug: z.string().trim().max(96).nullable().optional(),
  topic: TOPICS_ENUM.optional(),
  level: LEVELS_ENUM.optional(),
  kind: z.string().trim().min(2).max(60).optional(),
  reason: z.string().trim().max(300).default(""),
});

const draftPatchSchema = z.object({
  summaryVi: z.string().trim().min(20, "Tóm tắt cần tối thiểu 20 ký tự").max(600),
  updateParagraphVi: z.string().trim().min(20, "Đoạn cập nhật cần tối thiểu 20 ký tự").max(900),
  relatedArticleSlug: z.string().trim().max(96).nullable().optional(),
  topic: TOPICS_ENUM.optional(),
  level: LEVELS_ENUM.optional(),
  kind: z.string().trim().min(2).max(60).optional(),
});

const runSchema = z.object({
  topic: z.union([TOPICS_ENUM, z.literal("all")]).optional(),
  days: z.number().int().min(7).max(365).optional(),
  perQuery: z.number().int().min(1).max(12).optional(),
  maxAiCalls: z.number().int().min(1).max(20).optional(),
});

const rewriteSchema = z.object({
  summaryVi: z.string().trim().min(10).max(600).optional(),
  updateParagraphVi: z.string().trim().min(10).max(900).optional(),
  instruction: z.string().trim().max(300).optional(),
});

const batchSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(30),
  action: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(300).default(""),
});

const manualPubmedSchema = z.object({
  mode: z.literal("pubmed"),
  pmidOrUrl: z.string().trim().min(5, "Vui lòng nhập mã PMID hoặc đường dẫn PubMed"),
  topic: TOPICS_ENUM.default("tao"),
  relatedArticleSlug: z.string().trim().max(96).nullable().optional(),
});

const manualCustomSchema = z.object({
  mode: z.literal("custom"),
  title: z.string().trim().min(10, "Tiêu đề nghiên cứu cần tối thiểu 10 ký tự").max(300),
  authors: z.string().trim().max(180).default("Nhóm tác giả"),
  venue: z.string().trim().min(2, "Cần ghi tên tạp chí hoặc tổ chức").max(160),
  year: z.number().int().min(1950).max(2100),
  url: z
    .string()
    .trim()
    .url("Đường dẫn tài liệu phải là URL hợp lệ")
    .refine((u) => /^https?:\/\//i.test(u), "Chỉ chấp nhận đường dẫn http/https"),
  topic: TOPICS_ENUM.default("tao"),
  kind: z.string().trim().min(2).max(60).default("Nghiên cứu khoa học"),
  level: LEVELS_ENUM.default("trung-binh"),
  summaryVi: z.string().trim().min(20, "Tóm tắt cần tối thiểu 20 ký tự").max(600),
  updateParagraphVi: z.string().trim().min(20, "Đoạn cập nhật cần tối thiểu 20 ký tự").max(900),
  relatedArticleSlug: z.string().trim().max(96).nullable().optional(),
});

const manualSchema = z.discriminatedUnion("mode", [manualPubmedSchema, manualCustomSchema]);

async function invalidatePublishedCaches(cache: KVNamespace) {
  await Promise.all([
    invalidatePrefix(cache, "articles:"),
    invalidatePrefix(cache, "refs:"),
    cache.delete("seo:sitemap"),
    cache.delete("seo:pillars"),
    cache.delete("search:corpus:v1"),
  ]);
}

/** Hàng chờ duyệt nội dung (/admin/hang-cho): mọi nội dung AI soạn chỉ lên trang khi quản trị bấm Duyệt. */
export const updateRoutes = new Hono<AppBindings>()
  .use("*", rateLimit(90, "admin"), requireAdmin)
  .get("/meta", async (c) => {
    const { updates } = container(c.env);
    const [stats, articles, history] = await Promise.all([
      updates.stats ? updates.stats() : Promise.resolve({ pending: 0, approved: 0, rejected: 0, flaggedPending: 0, totalRefs: 0, articleUpdatesCount: 0, byTopicPending: {} }),
      updates.articleOptions ? updates.articleOptions() : Promise.resolve([]),
      updates.auditHistory ? updates.auditHistory(30) : Promise.resolve([]),
    ]);
    return c.json({ stats, articles, history }, 200, { "Cache-Control": "no-store" });
  })
  .get("/queue", async (c) => {
    const { updates } = container(c.env);
    const statusParam = c.req.query("status");
    const topicParam = c.req.query("topic");
    const levelParam = c.req.query("level");
    const flaggedParam = c.req.query("flagged");
    const qParam = c.req.query("q");

    const hasFilters = Boolean(statusParam || topicParam || levelParam || flaggedParam || qParam);
    if (!hasFilters || !updates.list) {
      return c.json(await updates.pending(), 200, { "Cache-Control": "no-store" });
    }

    const status =
      statusParam === "approved" || statusParam === "rejected" || statusParam === "all"
        ? statusParam
        : "pending";
    const topic =
      topicParam && TOPICS_ENUM.safeParse(topicParam).success ? (topicParam as Topic) : "all";
    const level =
      levelParam && LEVELS_ENUM.safeParse(levelParam).success ? (levelParam as EvidenceLevel) : "all";

    const items = await updates.list({
      status,
      topic,
      level,
      flaggedOnly: flaggedParam === "1" || flaggedParam === "true",
      q: qParam ?? "",
    });
    return c.json(items, 200, { "Cache-Control": "no-store" });
  })
  .post("/run", rateLimit(5, "updates-run"), async (c) => {
    const raw = await c.req.json().catch(() => ({}));
    const parsed = runSchema.safeParse(raw ?? {});
    if (!parsed.success) {
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Tham số quét PubMed không hợp lệ");
    }
    const result = await collectStudies(container(c.env), parsed.data);
    return c.json(result, 200, { "Cache-Control": "no-store" });
  })
  .post("/queue/manual", rateLimit(20, "updates-manual"), async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = manualSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Dữ liệu thêm nghiên cứu không hợp lệ");
    }
    const deps = container(c.env);
    const slugs = await deps.updates.articleSlugs();
    const validSlug = (s?: string | null) => (s && slugs.includes(s) ? s : null);

    if (parsed.data.mode === "pubmed") {
      const pmid = extractPmid(parsed.data.pmidOrUrl);
      if (!pmid) {
        throw new AppError("VALIDATION", "Không nhận diện được mã PMID hợp lệ (vd: 40953712 hoặc link PubMed).");
      }
      const known = await deps.updates.knownIds([pmid]);
      if (known.has(pmid)) {
        throw new AppError("CONFLICT", `Nghiên cứu PMID ${pmid} đã có trong hệ thống hàng chờ.`);
      }
      const study = deps.source.fetchByPmid ? await deps.source.fetchByPmid(pmid) : null;
      if (!study) {
        throw new AppError("NOT_FOUND", `Không tìm thấy bài báo có tóm tắt đầy đủ trên PubMed cho PMID ${pmid}.`);
      }
      const ev = classifyEvidence(study.pubTypes, study.abstract);
      let summaryVi = `${ev.kind} (${study.year}, ${study.journal}): ${study.title}. Cần biên tập viên đối chiếu chi tiết bản tóm tắt trước khi duyệt.`;
      let updateParagraphVi = `Nghiên cứu mới (${study.year}): ${study.title} đăng trên ${study.journal} cung cấp thêm dữ liệu về nhóm dưỡng chất liên quan; cần thêm nghiên cứu dài hạn để khẳng định.`;
      let relatedSlug = validSlug(parsed.data.relatedArticleSlug);
      let usedAi = false;

      try {
        const draft = await deps.ai.draft({ ...study, topic: parsed.data.topic }, slugs);
        summaryVi = draft.summaryVi;
        updateParagraphVi = draft.updateParagraphVi;
        if (!relatedSlug) relatedSlug = validSlug(draft.relatedArticleSlug);
        usedAi = true;
      } catch {
        /* fallback bản nháp trung tính để biên tập viên sửa ngay */
      }

      const check = checkCompliance(summaryVi, updateParagraphVi);
      const entry = {
        source: "pubmed" as const,
        externalId: pmid,
        topic: parsed.data.topic,
        kind: ev.kind,
        level: ev.level,
        title: study.title,
        authors: study.authors || "Nhóm tác giả",
        venue: study.journal || "PubMed",
        year: study.year,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
        summaryVi,
        updateParagraphVi,
        relatedArticleSlug: relatedSlug,
        flags: check.reasons,
      };
      const saved = deps.updates.enqueueReturning
        ? await deps.updates.enqueueReturning(entry)
        : (await deps.updates.enqueue(entry), { inserted: true, item: null });

      return c.json({ ok: true, usedAi, inserted: saved.inserted, item: saved.item }, 201, {
        "Cache-Control": "no-store",
      });
    }

    const d = parsed.data;
    const check = checkCompliance(d.summaryVi, d.updateParagraphVi);
    const entry = {
      source: "manual" as const,
      externalId: `manual-${crypto.randomUUID().slice(0, 12)}`,
      topic: d.topic,
      kind: d.kind,
      level: d.level,
      title: d.title,
      authors: d.authors || "Nhóm tác giả",
      venue: d.venue,
      year: d.year,
      url: d.url,
      summaryVi: d.summaryVi,
      updateParagraphVi: d.updateParagraphVi,
      relatedArticleSlug: validSlug(d.relatedArticleSlug),
      flags: check.reasons,
    };
    const saved = deps.updates.enqueueReturning
      ? await deps.updates.enqueueReturning(entry)
      : (await deps.updates.enqueue(entry), { inserted: true, item: null });
    return c.json({ ok: true, usedAi: false, inserted: saved.inserted, item: saved.item }, 201, {
      "Cache-Control": "no-store",
    });
  })
  .post("/queue/batch", async (c) => {
    const parsed = batchSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      throw new AppError("VALIDATION", "Danh sách thao tác hàng loạt không hợp lệ");
    }
    const { updates } = container(c.env);
    const actor = (await adminIdentity(c))?.email ?? "admin";
    const processed: number[] = [];
    const skipped: { id: number; reason: string }[] = [];

    for (const id of parsed.data.ids) {
      const item = await updates.get(id);
      if (!item || item.status !== "pending") {
        skipped.push({ id, reason: "Không còn ở trạng thái chờ duyệt" });
        continue;
      }
      if (parsed.data.action === "reject") {
        await updates.reject(id, actor, parsed.data.reason || "Bỏ hàng loạt");
        processed.push(id);
        continue;
      }
      const check = checkCompliance(item.summaryVi, item.updateParagraphVi);
      if (!check.ok) {
        skipped.push({ id, reason: `Chưa đạt tuân thủ: ${check.reasons.join("; ")}` });
        continue;
      }
      await updates.approve(item, actor);
      processed.push(id);
    }

    if (parsed.data.action === "approve" && processed.length > 0) {
      await invalidatePublishedCaches(c.env.CACHE);
    }
    return c.json({ ok: true, processed, skipped }, 200, { "Cache-Control": "no-store" });
  })
  .patch("/queue/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) throw new AppError("VALIDATION", "Mã mục không hợp lệ");
    const parsed = draftPatchSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Dữ liệu lưu nháp không hợp lệ");
    }
    const { updates } = container(c.env);
    const slugs = await updates.articleSlugs();
    const relatedSlug =
      parsed.data.relatedArticleSlug && slugs.includes(parsed.data.relatedArticleSlug)
        ? parsed.data.relatedArticleSlug
        : null;
    const check = checkCompliance(parsed.data.summaryVi, parsed.data.updateParagraphVi);
    const updated = updates.updateDraft
      ? await updates.updateDraft(id, {
          summaryVi: parsed.data.summaryVi,
          updateParagraphVi: parsed.data.updateParagraphVi,
          relatedArticleSlug: relatedSlug,
          topic: parsed.data.topic,
          level: parsed.data.level,
          kind: parsed.data.kind,
          flags: check.reasons,
        })
      : null;
    if (!updated) throw new AppError("NOT_FOUND", "Mục không còn trong hàng chờ để lưu nháp");
    return c.json({ ok: true, item: updated, compliance: check }, 200, { "Cache-Control": "no-store" });
  })
  .post("/queue/:id/rewrite", rateLimit(20, "updates-rewrite"), async (c) => {
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) throw new AppError("VALIDATION", "Mã mục không hợp lệ");
    const raw = await c.req.json().catch(() => ({}));
    const parsed = rewriteSchema.safeParse(raw ?? {});
    if (!parsed.success) {
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message ?? "Yêu cầu viết lại không hợp lệ");
    }
    const { updates, ai } = container(c.env);
    const item = await updates.get(id);
    if (!item || item.status !== "pending") {
      throw new AppError("NOT_FOUND", "Mục không còn trong hàng chờ");
    }
    const baseSummary = parsed.data.summaryVi ?? item.summaryVi;
    const baseParagraph = parsed.data.updateParagraphVi ?? item.updateParagraphVi;
    const baseCheck = checkCompliance(baseSummary, baseParagraph);

    if (typeof ai.rewrite !== "function") {
      throw new AppError("CONFLICT", "Bộ AI viết lại chưa sẵn sàng");
    }
    const rewritten = await ai.rewrite({
      title: item.title,
      year: item.year,
      venue: item.venue,
      summaryVi: baseSummary,
      updateParagraphVi: baseParagraph,
      flags: baseCheck.reasons,
      instruction: parsed.data.instruction,
    });
    const finalCheck = checkCompliance(rewritten.summaryVi, rewritten.updateParagraphVi);
    const saved = updates.updateDraft
      ? await updates.updateDraft(id, {
          summaryVi: rewritten.summaryVi,
          updateParagraphVi: rewritten.updateParagraphVi,
          relatedArticleSlug: item.relatedArticleSlug,
          flags: finalCheck.reasons,
        })
      : null;

    return c.json(
      {
        ok: true,
        usedAi: rewritten.usedAi,
        item: saved ?? { ...item, ...rewritten, flags: finalCheck.reasons },
        compliance: finalCheck,
      },
      200,
      { "Cache-Control": "no-store" },
    );
  })
  .post("/queue/:id/restore", async (c) => {
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) throw new AppError("VALIDATION", "Mã mục không hợp lệ");
    const { updates } = container(c.env);
    const item = await updates.get(id);
    if (!item || item.status !== "rejected") {
      throw new AppError("NOT_FOUND", "Chỉ có thể khôi phục mục đã bỏ");
    }
    const actor = (await adminIdentity(c))?.email ?? "admin";
    if (updates.restore) {
      await updates.restore(id, actor);
    }
    return c.json({ ok: true }, 200, { "Cache-Control": "no-store" });
  })
  .post("/queue/:id", async (c) => {
    const d = decisionSchema.safeParse(await c.req.json().catch(() => null));
    if (!d.success) {
      throw new AppError("VALIDATION", d.error.issues[0]?.message ?? "Dữ liệu duyệt không hợp lệ");
    }
    const { updates } = container(c.env);
    const item = await updates.get(Number(c.req.param("id")));
    if (!item || item.status !== "pending") {
      throw new AppError("NOT_FOUND", "Mục không còn trong hàng chờ");
    }
    const actor = (await adminIdentity(c))?.email ?? "admin";
    if (d.data.action === "reject") {
      await updates.reject(item.id, actor, d.data.reason);
      return c.json({ ok: true }, 200, { "Cache-Control": "no-store" });
    }
    const slugs = await updates.articleSlugs();
    const nextSlug =
      d.data.relatedArticleSlug === undefined
        ? item.relatedArticleSlug
        : d.data.relatedArticleSlug && slugs.includes(d.data.relatedArticleSlug)
          ? d.data.relatedArticleSlug
          : null;

    const final = {
      ...item,
      summaryVi: d.data.summaryVi ?? item.summaryVi,
      updateParagraphVi: d.data.updateParagraphVi ?? item.updateParagraphVi,
      relatedArticleSlug: nextSlug,
      topic: d.data.topic ?? item.topic,
      level: d.data.level ?? item.level,
      kind: d.data.kind ?? item.kind,
    };
    const check = checkCompliance(final.summaryVi, final.updateParagraphVi);
    if (!check.ok) {
      throw new AppError("VALIDATION", `Chưa đạt tuân thủ: ${check.reasons.join("; ")}`);
    }
    await updates.approve(final, actor);
    await invalidatePublishedCaches(c.env.CACHE);
    return c.json({ ok: true }, 200, { "Cache-Control": "no-store" });
  });
