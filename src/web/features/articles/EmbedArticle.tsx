import { useEffect } from "react";
import { ArticlePage } from "./ArticlePage";

/** Bản nhúng vào cửa hàng Haravan: không header/footer, báo chiều cao cho trang mẹ để iframe co giãn. */
export function EmbedArticle() {
  useEffect(() => {
    const send = () => parent.postMessage({ type: "bo3:height", height: document.documentElement.scrollHeight }, "*");
    const ro = new ResizeObserver(send);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);
  return <ArticlePage embed />;
}
