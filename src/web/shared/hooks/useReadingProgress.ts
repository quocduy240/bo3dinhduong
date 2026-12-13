import { useEffect, useState } from "react";
import { track } from "../api/client";

export function useReadingProgress(slug: string) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const marks = new Set<number>();
    const on = () => {
      const h = document.documentElement;
      const v = Math.min(100, Math.round((h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100));
      setP(v);
      for (const m of [25, 50, 75, 100]) if (v >= m && !marks.has(m)) { marks.add(m); track("read_depth", slug, m); }
    };
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [slug]);
  return p;
}
