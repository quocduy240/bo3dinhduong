import { useCallback, useEffect } from "react";

/** Gửi chiều cao hiện tại lên trang mẹ qua postMessage để iframe tự co giãn, tránh thanh cuộn kép. */
export function useEmbedHeight() {
  const sendHeight = useCallback(() => {
    if (typeof window === "undefined" || window.parent === window) return;
    const height = Math.ceil(
      Math.max(
        document.body?.getBoundingClientRect().height ?? 0,
        document.documentElement?.scrollHeight ?? 0,
      ),
    );
    if (height > 0) {
      window.parent.postMessage({ type: "bo3:height", height }, "*");
    }
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(sendHeight);
    const ro = new ResizeObserver(sendHeight);
    ro.observe(document.body);
    window.addEventListener("load", sendHeight);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("load", sendHeight);
    };
  }, [sendHeight]);

  return sendHeight;
}
