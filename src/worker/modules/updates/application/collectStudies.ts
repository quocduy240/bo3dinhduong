import type { Topic } from "@shared/contracts";
import { checkCompliance } from "../domain/compliance";
import { classifyEvidence } from "../domain/evidence";
import type { AiWriter, StudySource, UpdateRepository } from "./ports";

/** Truy vấn PubMed theo chủ đề: chỉ phân tích gộp, tổng quan hệ thống, thử nghiệm ngẫu nhiên trên người. */
export const QUERIES: { topic: Topic; q: string }[] = (
  [
    { topic: "tao", q: "(spirulina[tiab] OR arthrospira[tiab])" },
    { topic: "tao", q: "chlorella[tiab]" },
    { topic: "co", q: '(wheatgrass[tiab] OR "wheat grass"[tiab] OR "Triticum aestivum"[tiab] AND juice[tiab])' },
    { topic: "greens", q: '("Bacillus coagulans"[tiab] OR chlorophyllin[tiab] OR "greens powder"[tiab])' },
  ] as { topic: Topic; q: string }[]
).map((x) => ({
  ...x,
  q: `${x.q} AND (meta-analysis[pt] OR systematic review[pt] OR randomized controlled trial[pt]) AND humans[mh]`,
}));

export interface CollectDeps {
  source: StudySource;
  ai: AiWriter;
  repo: UpdateRepository;
}

export interface CollectOptions {
  days?: number;
  perQuery?: number;
  maxAiCalls?: number;
  topic?: Topic | "all";
}

/**
 * Chạy hằng tuần hoặc theo lệnh từ /admin/hang-cho.
 * Code thuần: tìm, loại trùng, xếp mức bằng chứng.
 * AI chỉ soạn tiếng Việt; mọi bản nháp vào hàng chờ, KHÔNG tự đăng.
 */
export async function collectStudies(
  d: CollectDeps,
  opts: CollectOptions = {},
) {
  const days = Math.min(Math.max(opts.days ?? 30, 7), 365);
  const perQuery = Math.min(Math.max(opts.perQuery ?? 5, 1), 12);
  const maxAiCalls = Math.min(Math.max(opts.maxAiCalls ?? 10, 1), 20);
  const activeQueries =
    opts.topic && opts.topic !== "all" ? QUERIES.filter((x) => x.topic === opts.topic) : QUERIES;

  const slugs = await d.repo.articleSlugs();
  let found = 0,
    queued = 0,
    flagged = 0,
    aiCalls = 0;
  const errors: string[] = [];
  for (const { topic, q } of activeQueries) {
    const studies = (await d.source.search(q, days, perQuery)).map((s) => ({ ...s, topic }));
    found += studies.length;
    const known = await d.repo.knownIds(studies.map((s) => s.pmid));
    for (const s of studies) {
      if (known.has(s.pmid) || aiCalls >= maxAiCalls) continue;
      known.add(s.pmid);
      aiCalls++;
      try {
        const draft = await d.ai.draft(s, slugs);
        const c = checkCompliance(draft.summaryVi, draft.updateParagraphVi);
        const ev = classifyEvidence(s.pubTypes, s.abstract);
        await d.repo.enqueue({
          source: "pubmed",
          externalId: s.pmid,
          topic,
          kind: ev.kind,
          level: ev.level,
          title: s.title,
          authors: s.authors,
          venue: s.journal,
          year: s.year,
          url: `https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/`,
          summaryVi: draft.summaryVi,
          updateParagraphVi: draft.updateParagraphVi,
          relatedArticleSlug:
            draft.relatedArticleSlug && slugs.includes(draft.relatedArticleSlug)
              ? draft.relatedArticleSlug
              : null,
          flags: c.reasons,
        });
        queued++;
        if (!c.ok) flagged++;
      } catch (e) {
        errors.push(`${s.pmid}: ${String(e).slice(0, 120)}`); // lỗi AI không làm hỏng cả lượt chạy
      }
    }
  }
  return { found, queued, flagged, aiCalls, errors };
}
