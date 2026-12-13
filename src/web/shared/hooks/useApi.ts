import { useEffect, useState } from "react";
import { api } from "../api/client";

const memory = new Map<string, unknown>();

/** Tải dữ liệu có cache trong phiên: quay lại trang đã xem là hiện ngay, đồng thời làm mới ngầm. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>(() => (path ? (memory.get(path) as T | undefined) : undefined));
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    if (!path) return;
    let alive = true;
    setError(null);
    if (memory.has(path)) setData(memory.get(path) as T);
    api<T>(path).then((d) => { memory.set(path, d); if (alive) setData(d); }).catch((e: Error) => alive && setError(e));
    return () => { alive = false; };
  }, [path]);
  return { data, error, loading: !data && !error };
}
