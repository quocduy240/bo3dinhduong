import { useEffect } from "react";
import { track } from "../api/client";

export function useSeo(title: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} | Bộ 3 dinh dưỡng` : "Bộ 3 dinh dưỡng xanh";
    if (description) {
      let m = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
      m.content = description;
    }
    track("page_view", title);
  }, [title, description]);
}
