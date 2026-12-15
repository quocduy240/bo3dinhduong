import type { EvidenceLevel, Topic } from "@shared/contracts";

export interface StudyCandidate {
  pmid: string; title: string; authors: string; journal: string; year: number;
  pubTypes: string[]; abstract: string; topic: Topic;
}

export interface AiDraft { summaryVi: string; relatedArticleSlug: string | null; updateParagraphVi: string }

export interface RewriteInput {
  title: string;
  year: number;
  venue: string;
  summaryVi: string;
  updateParagraphVi: string;
  flags: string[];
  instruction?: string;
}

export interface RewriteResult {
  summaryVi: string;
  updateParagraphVi: string;
  usedAi: boolean;
}

export type QueueStatus = "pending" | "approved" | "rejected";

export interface QueueItem {
  id: number;
  source: "pubmed" | "manual";
  externalId: string;
  topic: Topic;
  kind: string;
  level: EvidenceLevel;
  title: string;
  authors: string;
  venue: string;
  year: number;
  url: string;
  summaryVi: string;
  relatedArticleSlug: string | null;
  updateParagraphVi: string;
  status: QueueStatus;
  flags: string[];
  createdAt: string;
  decidedAt?: string | null;
}

export interface QueueFilter {
  status?: QueueStatus | "all";
  topic?: Topic | "all";
  level?: EvidenceLevel | "all";
  flaggedOnly?: boolean;
  q?: string;
  limit?: number;
}

export interface DraftPatch {
  summaryVi: string;
  updateParagraphVi: string;
  relatedArticleSlug: string | null;
  topic?: Topic;
  level?: EvidenceLevel;
  kind?: string;
  flags: string[];
}

export interface QueueStats {
  pending: number;
  approved: number;
  rejected: number;
  flaggedPending: number;
  totalRefs: number;
  articleUpdatesCount: number;
  byTopicPending: Record<string, number>;
}

export interface ArticleOption {
  slug: string;
  title: string;
  topic: Topic;
}

export interface AuditLogEntry {
  id: number;
  actor: string;
  action: string;
  target: string;
  detail: string;
  at: string;
}

export interface StudySource {
  search(query: string, days: number, max: number): Promise<StudyCandidate[]>;
  fetchByPmid?(pmid: string): Promise<Omit<StudyCandidate, "topic"> | null>;
}

export interface AiWriter {
  draft(study: StudyCandidate, articleSlugs: string[]): Promise<AiDraft>;
  rewrite?(input: RewriteInput): Promise<RewriteResult>;
}

export interface UpdateRepository {
  knownIds(ids: string[]): Promise<Set<string>>;
  enqueue(item: Omit<QueueItem, "id" | "status" | "createdAt" | "decidedAt">): Promise<void>;
  enqueueReturning?(item: Omit<QueueItem, "id" | "status" | "createdAt" | "decidedAt">): Promise<{ inserted: boolean; item: QueueItem | null }>;
  pending(): Promise<QueueItem[]>;
  list?(filter?: QueueFilter): Promise<QueueItem[]>;
  stats?(): Promise<QueueStats>;
  get(id: number): Promise<QueueItem | null>;
  updateDraft?(id: number, patch: DraftPatch): Promise<QueueItem | null>;
  /** Duyệt: thêm vào thư viện + chèn "Cập nhật mới" vào bài (một giao dịch D1 batch) + ghi nhật ký. */
  approve(item: QueueItem, actor: string): Promise<void>;
  reject(id: number, actor: string, reason: string): Promise<void>;
  restore?(id: number, actor: string): Promise<void>;
  articleSlugs(): Promise<string[]>;
  articleOptions?(): Promise<ArticleOption[]>;
  auditHistory?(limit?: number): Promise<AuditLogEntry[]>;
}
