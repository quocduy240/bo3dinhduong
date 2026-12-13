import { ArticlePage } from "./ArticlePage";
import { useEmbedHeight } from "../../shared/hooks/useEmbedHeight";

/** Bản nhúng vào cửa hàng Haravan: không header/footer, báo chiều cao cho trang mẹ để iframe co giãn. */
export function EmbedArticle() {
  useEmbedHeight();
  return <ArticlePage embed />;
}
