import { useEffect } from "react";
import { SITE_NAME } from "@shared/brand";
import { track } from "../api/client";

export function useSeo(title: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
    if (description) {
      let m = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
      m.content = description;
    }
    track("page_view", title);
  }, [title, description]);
}
