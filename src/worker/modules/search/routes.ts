import { Hono } from "hono";
import type { EvidenceLevel, Topic } from "@shared/contracts";
import type { AppBindings } from "../../core/env";
import { normalizeVi } from "@shared/text";
import { cached, runBg } from "../../core/http/cache";
import { container } from "../../container";
import { listPublicProjectDiagrams } from "../diagrams/application/useCases";
import { recordSearchOutcome } from "../analytics/insights";

interface ArticleHit {
  slug: string;
  title: string;
  topic: Topic;
  snippet: string;
}

interface VideoSearchRow {
  youtube_id: string;
  title: string;
  description: string | null;
  topic: Topic;
  start_seconds: number;
}

interface GlossaryRow {
  term: string;
  definition: string;
}

interface RefRow {
  id: number;
  topic: Topic;
  kind: string;
  level: EvidenceLevel;
  year: number;
  authors: string;
  title: string;
  venue: string;
  summary_vi: string;
  url: string | null;
}

interface SearchCorpus {
  videos: VideoSearchRow[];
  glossary: GlossaryRow[];
  references: RefRow[];
  diagrams: { slug: string; title: string; diagramType?: string; engine: "mermaid" | "infographic"; embedUrl: string }[];
}

export interface UnifiedSearchResponse {
  query: string;
  articles: ArticleHit[];
  videos: { youtubeId: string; title: string; topic: Topic; startSeconds: number }[];
  glossary: { term: string; definition: string }[];
  references: {
    id: number;
    title: string;
    authors: string;
    year: number;
    level: EvidenceLevel;
    topic: Topic;
    summaryVi: string;
    url: string | null;
  }[];
  diagrams: { slug: string; title: string; engine: "mermaid" | "infographic"; embedUrl: string; builtIn?: boolean }[];
}

const BUILT_IN_SEARCH_DIAGRAMS = [
  {
    slug: "bo3-lich-uong-ngay",
    title: "Lịch phối hợp Bộ 3 dinh dưỡng xanh trong ngày (sáng – trưa – chiều & tuần đầu)",
    engine: "infographic" as const,
    embedUrl: "/so-do",
    builtIn: true,
  },
  {
    slug: "bo3-chuoi-chat-luong",
    title: "Chuỗi 6 bước kiểm soát chất lượng: hữu cơ, phá vách, kiểm nghiệm độc lập & cGMP",
    engine: "infographic" as const,
    embedUrl: "/so-do",
    builtIn: true,
  },
  {
    slug: "bo3-quy-trinh-bien-soan",
    title: "Quy trình biên soạn kiểm duyệt PubMed & Thang 5 mức bằng chứng khoa học",
    engine: "infographic" as const,
    embedUrl: "/so-do",
    builtIn: true,
  },
];

function matchesAllTerms(haystack: string, terms: string[]): boolean {
  const norm = normalizeVi(haystack);
  return terms.every((t) => norm.includes(t));
}

/** Tìm kiếm toàn văn bằng D1 FTS5 (tương thích ngược) + Tìm kiếm hợp nhất 5-trong-1 (/unified) dùng corpus cache KV. */
export const searchRoutes = new Hono<AppBindings>()
  .get("/", async (c) => {
    const raw = (c.req.query("q") ?? "").slice(0, 80);
    const terms = normalizeVi(raw).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((t) => t.length > 1);
    if (!terms.length) return c.json([]);
    const match = terms.map((t) => `${t}*`).join(" ");
    const { results } = await c.env.DB
      .prepare(
        `SELECT a.slug, a.title, a.topic, snippet(articles_fts, 2, '<mark>', '</mark>', '…', 16) AS snippet
         FROM articles_fts JOIN articles a ON a.id = articles_fts.rowid
         WHERE articles_fts MATCH ?1 AND a.status='published' ORDER BY rank LIMIT 10`,
      )
      .bind(match)
      .all<ArticleHit>();
    return c.json(results, 200, { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" });
  })
  .get("/unified", async (c) => {
    const raw = (c.req.query("q") ?? "").trim().slice(0, 80);
    const terms = normalizeVi(raw)
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 1);
    if (!terms.length) {
      const empty: UnifiedSearchResponse = {
        query: raw,
        articles: [],
        videos: [],
        glossary: [],
        references: [],
        diagrams: [],
      };
      return c.json(empty);
    }

    const ftsMatch = terms.map((t) => `${t}*`).join(" ");

    const [articlesRes, corpus] = await Promise.all([
      c.env.DB.prepare(
        `SELECT a.slug, a.title, a.topic, snippet(articles_fts, 2, '<mark>', '</mark>', '…', 16) AS snippet
         FROM articles_fts JOIN articles a ON a.id = articles_fts.rowid
         WHERE articles_fts MATCH ?1 AND a.status='published' ORDER BY rank LIMIT 6`,
      )
        .bind(ftsMatch)
        .all<ArticleHit>()
        .catch(() => ({ results: [] as ArticleHit[] })),
      cached<SearchCorpus>(
        c.env.CACHE,
        "search:corpus:v1",
        600,
        async () => {
          const [videosRes, glossaryRes, refsRes, liveDiagramsRes] = await Promise.all([
            c.env.DB.prepare(
              `SELECT youtube_id, title, description, topic, start_seconds
               FROM videos WHERE status='published' ORDER BY pinned DESC, published_at DESC LIMIT 60`,
            )
              .all<VideoSearchRow>()
              .catch(() => ({ results: [] as VideoSearchRow[] })),
            c.env.DB.prepare("SELECT term, definition FROM glossary")
              .all<GlossaryRow>()
              .catch(() => ({ results: [] as GlossaryRow[] })),
            c.env.DB.prepare("SELECT id, topic, kind, level, year, authors, title, venue, summary_vi, url FROM refs ORDER BY year DESC")
              .all<RefRow>()
              .catch(() => ({ results: [] as RefRow[] })),
            listPublicProjectDiagrams(container(c.env).diagrams).catch(() => ({
              diagrams: [],
              serviceAvailable: false,
            })),
          ]);
          return {
            videos: videosRes.results,
            glossary: glossaryRes.results,
            references: refsRes.results,
            diagrams: liveDiagramsRes.diagrams.map((d) => ({
              slug: d.slug,
              title: d.title,
              diagramType: d.diagramType,
              engine: d.engine,
              embedUrl: d.embedUrl,
            })),
          };
        },
        c,
      ),
    ]);

    const articles = articlesRes.results;
    const videos = corpus.videos
      .filter((v) => matchesAllTerms(`${v.title} ${v.description ?? ""} ${v.topic}`, terms))
      .slice(0, 5)
      .map((v) => ({
        youtubeId: v.youtube_id,
        title: v.title,
        topic: v.topic,
        startSeconds: v.start_seconds,
      }));

    const glossary = corpus.glossary
      .filter((g) => matchesAllTerms(`${g.term} ${g.definition}`, terms))
      .slice(0, 5);

    const references = corpus.references
      .filter((r) => matchesAllTerms(`${r.title} ${r.summary_vi} ${r.authors} ${r.venue} ${r.topic}`, terms))
      .slice(0, 5)
      .map((r) => ({
        id: r.id,
        title: r.title,
        authors: r.authors,
        year: r.year,
        level: r.level,
        topic: r.topic,
        summaryVi: r.summary_vi,
        url: r.url,
      }));

    const liveDiagrams = corpus.diagrams
      .filter((d) => matchesAllTerms(`${d.title} ${d.slug} ${d.diagramType ?? ""}`, terms))
      .map((d) => ({
        slug: d.slug,
        title: d.title,
        engine: d.engine,
        embedUrl: d.embedUrl,
      }));
    const liveSlugs = new Set(liveDiagrams.map((d) => d.slug));
    const builtInMatched = BUILT_IN_SEARCH_DIAGRAMS.filter(
      (b) => !liveSlugs.has(b.slug) && matchesAllTerms(`${b.title} ${b.slug}`, terms),
    );
    const diagrams = [...liveDiagrams, ...builtInMatched].slice(0, 4);

    const totalHits = articles.length + videos.length + glossary.length + references.length + diagrams.length;
    runBg(c, recordSearchOutcome(c.env.CACHE, raw, totalHits));

    const payload: UnifiedSearchResponse = {
      query: raw,
      articles,
      videos,
      glossary,
      references,
      diagrams,
    };
    return c.json(payload, 200, { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" });
  });
