import { useEffect, useState } from "react";
import { api } from "../api/client";

type CacheEntry = { data: unknown; at: number };

const STALE_MS = 30_000;
const MAX_CACHE_ENTRIES = 80;

const memory = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<unknown>>();

function setCache(path: string, data: unknown) {
  if (memory.has(path)) memory.delete(path);
  memory.set(path, { data, at: Date.now() });
  if (memory.size > MAX_CACHE_ENTRIES) {
    const oldest = memory.keys().next().value;
    if (oldest !== undefined) memory.delete(oldest);
  }
}

function fetchShared<T>(path: string): Promise<T> {
  const existing = inFlight.get(path);
  if (existing) return existing as Promise<T>;
  const req = api<T>(path)
    .then((d) => {
      setCache(path, d);
      return d;
    })
    .finally(() => {
      inFlight.delete(path);
    });
  inFlight.set(path, req);
  return req;
}

/** Tải trước dữ liệu API vào bộ nhớ đệm (dùng khi người dùng di chuột hoặc chạm tab). */
export function prefetchApi<T = unknown>(path: string) {
  const cached = memory.get(path);
  if (cached && Date.now() - cached.at < STALE_MS) return;
  void fetchShared<T>(path).catch(() => {});
}

/** Xoá cache client theo tiền tố (dùng khi cần ép tải lại sau cập nhật). */
export function invalidateApiCache(prefix?: string) {
  if (!prefix) {
    memory.clear();
    return;
  }
  for (const key of memory.keys()) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
}

/** Tải dữ liệu có cache trong phiên + gộp request trùng lặp: quay lại trang đã xem là hiện ngay. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>(() =>
    path ? (memory.get(path)?.data as T | undefined) : undefined,
  );
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!path) return;
    let alive = true;
    setError(null);
    const hit = memory.get(path);
    if (hit) {
      setData(hit.data as T);
      // Còn mới trong 30 giây: không gọi mạng dư thừa
      if (Date.now() - hit.at < STALE_MS) return () => { alive = false; };
    }
    fetchShared<T>(path)
      .then((d) => { if (alive) setData(d); })
      .catch((e: Error) => { if (alive) setError(e); });
    return () => { alive = false; };
  }, [path]);

  return { data, error, loading: !data && !error };
}

