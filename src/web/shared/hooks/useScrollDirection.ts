// src/web/shared/hooks/useScrollDirection.ts
import { useEffect, useState } from "react";

/** Hướng cuộn gần nhất: ẩn nút nổi khi người đọc cuộn xuống đọc, hiện lại khi cuộn lên. */
export function useScrollDirection(threshold = 8): "up" | "down" {
  const [dir, setDir] = useState<"up" | "down">("up");
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      if (Math.abs(y - last) < threshold) return;
      setDir(y > last && y > 120 ? "down" : "up");
      last = y;
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [threshold]);
  return dir;
}
