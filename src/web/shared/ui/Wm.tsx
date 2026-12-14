// src/web/shared/ui/Wm.tsx
import type { ReactNode } from "react";
import { useWatermarkText } from "../hooks/usePublicSettings";

/** Bọc ảnh để hiện dấu ấn "Duy Vo" ở góc dưới phải. Tắt trong /admin thì chỉ còn ảnh. */
export function Wm({ children, block = false, className = "" }: { children: ReactNode; block?: boolean; className?: string }) {
  const text = useWatermarkText();
  if (!text) return <>{children}</>;
  return <span className={`wm ${block ? "wm-block" : ""} ${className}`} data-wm={text}>{children}</span>;
}
