import { normalizeVi } from "@shared/text";

export interface InsightsSnapshot {
  updatedAt: string;
  totals: {
    pageViews: number;
    consultClicks: number;
    zaloOpens: number;
    videoPlays: number;
    searches: number;
    plannerUses: number;
    authenticityChecks: number;
  };
  topPaths: { path: string; count: number }[];
  topSearches: { query: string; count: number }[];
  zeroResultSearches: { query: string; count: number }[];
}

interface StoredInsights {
  updatedAt: string;
  totals: InsightsSnapshot["totals"];
  paths: Record<string, number>;
  searches: Record<string, number>;
  zeroSearches: Record<string, number>;
}

const INSIGHTS_KEY = "insights:pulse:v1";
const MAX_BUCKETS = 30;
const TTL_SECONDS = 60 * 60 * 24 * 90; // 90 ngày

function emptyStored(): StoredInsights {
  return {
    updatedAt: new Date().toISOString(),
    totals: {
      pageViews: 0,
      consultClicks: 0,
      zaloOpens: 0,
      videoPlays: 0,
      searches: 0,
      plannerUses: 0,
      authenticityChecks: 0,
    },
    paths: {},
    searches: {},
    zeroSearches: {},
  };
}

function trimMap(map: Record<string, number>, max = MAX_BUCKETS): Record<string, number> {
  const entries = Object.entries(map);
  if (entries.length <= max) return map;
  entries.sort((a, b) => b[1] - a[1]);
  return Object.fromEntries(entries.slice(0, max));
}

function toSortedList<K extends string>(
  map: Record<string, number>,
  keyName: K,
  limit = 12,
): ({ [P in K]: string } & { count: number })[] {
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([k, count]) => ({ [keyName]: k, count }) as { [P in K]: string } & { count: number });
}

async function readStored(kv: KVNamespace): Promise<StoredInsights> {
  try {
    const raw = await kv.get(INSIGHTS_KEY);
    if (!raw) return emptyStored();
    const parsed = JSON.parse(raw) as Partial<StoredInsights>;
    return {
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
      totals: { ...emptyStored().totals, ...(parsed.totals ?? {}) },
      paths: parsed.paths && typeof parsed.paths === "object" ? parsed.paths : {},
      searches: parsed.searches && typeof parsed.searches === "object" ? parsed.searches : {},
      zeroSearches: parsed.zeroSearches && typeof parsed.zeroSearches === "object" ? parsed.zeroSearches : {},
    };
  } catch {
    return emptyStored();
  }
}

async function writeStored(kv: KVNamespace, data: StoredInsights): Promise<void> {
  try {
    data.updatedAt = new Date().toISOString();
    data.paths = trimMap(data.paths);
    data.searches = trimMap(data.searches);
    data.zeroSearches = trimMap(data.zeroSearches);
    await kv.put(INSIGHTS_KEY, JSON.stringify(data), { expirationTtl: TTL_SECONDS });
  } catch {
    /* Không để lỗi thống kê ảnh hưởng trải nghiệm người dùng */
  }
}

export async function recordInsightEvent(
  kv: KVNamespace,
  ev: { name: string; path: string; label?: string },
): Promise<void> {
  const tracked = new Set([
    "page_view",
    "consult_click",
    "zalo_open",
    "video_play",
    "planner_complete",
    "authenticity_check",
  ]);
  if (!tracked.has(ev.name)) return;

  const data = await readStored(kv);
  if (ev.name === "page_view") {
    data.totals.pageViews += 1;
    const cleanPath = ev.path.split("?")[0]?.slice(0, 120) || "/";
    if (!cleanPath.startsWith("/admin")) {
      data.paths[cleanPath] = (data.paths[cleanPath] ?? 0) + 1;
    }
  } else if (ev.name === "consult_click") {
    data.totals.consultClicks += 1;
  } else if (ev.name === "zalo_open") {
    data.totals.zaloOpens += 1;
  } else if (ev.name === "video_play") {
    data.totals.videoPlays += 1;
  } else if (ev.name === "planner_complete") {
    data.totals.plannerUses += 1;
  } else if (ev.name === "authenticity_check") {
    data.totals.authenticityChecks += 1;
  }
  await writeStored(kv, data);
}

export async function recordSearchOutcome(
  kv: KVNamespace,
  rawQuery: string,
  totalHits: number,
): Promise<void> {
  const clean = rawQuery.trim().replace(/\s+/g, " ").slice(0, 60);
  if (normalizeVi(clean).length < 2) return;
  const key = clean.toLowerCase();
  const data = await readStored(kv);
  data.totals.searches += 1;
  data.searches[key] = (data.searches[key] ?? 0) + 1;
  if (totalHits === 0) {
    data.zeroSearches[key] = (data.zeroSearches[key] ?? 0) + 1;
  }
  await writeStored(kv, data);
}

export async function getInsightsSnapshot(kv: KVNamespace): Promise<InsightsSnapshot> {
  const data = await readStored(kv);
  return {
    updatedAt: data.updatedAt,
    totals: data.totals,
    topPaths: toSortedList(data.paths, "path", 12),
    topSearches: toSortedList(data.searches, "query", 12),
    zeroResultSearches: toSortedList(data.zeroSearches, "query", 12),
  };
}
