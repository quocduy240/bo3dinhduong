import { useCallback, useEffect, useState } from "react";

export type FontScale = "sm" | "md" | "lg";

export interface SavedArticleItem {
  slug: string;
  title: string;
  readingMinutes?: number;
  savedAt: string;
}

const FONT_KEY = "bo3_font_scale";
const SAVED_KEY = "bo3_saved_articles";

function readFontScale(): FontScale {
  try {
    const raw = localStorage.getItem(FONT_KEY);
    if (raw === "sm" || raw === "md" || raw === "lg") return raw;
  } catch {
    /* ignore */
  }
  return "md";
}

function readSavedArticles(): SavedArticleItem[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is SavedArticleItem =>
        Boolean(x) && typeof x.slug === "string" && typeof x.title === "string",
    );
  } catch {
    return [];
  }
}

/** Tiện ích cá nhân hoá đọc bài trên thiết bị: cỡ chữ A-/A+ và danh sách bài đã lưu (localStorage). */
export function useReaderPrefs() {
  const [fontScale, setFontScaleState] = useState<FontScale>(readFontScale);
  const [savedArticles, setSavedArticles] = useState<SavedArticleItem[]>(readSavedArticles);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === FONT_KEY) setFontScaleState(readFontScale());
      if (e.key === SAVED_KEY) setSavedArticles(readSavedArticles());
    };
    addEventListener("storage", onStorage);
    return () => removeEventListener("storage", onStorage);
  }, []);

  const setFontScale = useCallback((next: FontScale) => {
    setFontScaleState(next);
    try {
      localStorage.setItem(FONT_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const isSaved = useCallback(
    (slug: string) => savedArticles.some((x) => x.slug === slug),
    [savedArticles],
  );

  const toggleSaved = useCallback((item: { slug: string; title: string; readingMinutes?: number }) => {
    setSavedArticles((cur) => {
      const exists = cur.some((x) => x.slug === item.slug);
      const next = exists
        ? cur.filter((x) => x.slug !== item.slug)
        : [{ ...item, savedAt: new Date().toISOString() }, ...cur].slice(0, 20);
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const removeSaved = useCallback((slug: string) => {
    setSavedArticles((cur) => {
      const next = cur.filter((x) => x.slug !== slug);
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  return { fontScale, setFontScale, savedArticles, isSaved, toggleSaved, removeSaved };
}
