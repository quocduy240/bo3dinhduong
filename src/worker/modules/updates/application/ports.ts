import type { EvidenceLevel, Topic } from "@shared/contracts";

export interface StudyCandidate {
  pmid: string; title: string; authors: string; journal: string; year: number;
  pubTypes: string[]; abstract: string; topic: Topic;
}

export interface AiDraft { summaryVi: string; relatedArticleSlug: string | null; updateParagraphVi: string }

export interface QueueItem {
  id: number; source: "pubmed"; externalId: string; topic: Topic; kind: string; level: EvidenceLevel;
  title: string; authors: string; venue: string; year: number; url: string;
  summaryVi: string; relatedArticleSlug: string | null; updateParagraphVi: string;
  status: "pending" | "approved" | "rejected"; flags: string[]; createdAt: string;
}

export interface StudySource { search(query: string, days: number, max: number): Promise<StudyCandidate[]> }
export interface AiWriter { draft(study: StudyCandidate, articleSlugs: string[]): Promise<AiDraft> }

export interface UpdateRepository {
  knownIds(ids: string[]): Promise<Set<string>>;
  enqueue(item: Omit<QueueItem, "id" | "status" | "createdAt">): Promise<void>;
  pending(): Promise<QueueItem[]>;
  get(id: number): Promise<QueueItem | null>;
  /** Duyệt: thêm vào thư viện + chèn "Cập nhật mới" vào bài (một giao dịch D1 batch) + ghi nhật ký. */
  approve(item: QueueItem, actor: string): Promise<void>;
  reject(id: number, actor: string, reason: string): Promise<void>;
  articleSlugs(): Promise<string[]>;
}
