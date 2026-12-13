import type { AdminHealthSummaryDto } from "@shared/contracts";

export interface LinkTarget {
  sourceType: "ref" | "article";
  sourceId: string;
  sourceTitle: string;
  url: string;
}

export interface HeadCheckResult {
  statusCode: number | null;
  ok: boolean;
  error: string;
}

export interface LinkCheckRecord extends LinkTarget, HeadCheckResult {}

export interface LinkProber {
  head(url: string): Promise<HeadCheckResult>;
}

export interface HealthRepository {
  listLinkTargets(): Promise<LinkTarget[]>;
  saveLinkChecks(records: LinkCheckRecord[], activeTargets: LinkTarget[]): Promise<void>;
  markStaleArticles(cutoffSqlite: string): Promise<number>;
  getSummary(cutoffSqlite: string, now?: Date): Promise<AdminHealthSummaryDto>;
}
