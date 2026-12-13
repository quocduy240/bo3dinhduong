import { isHttpStatusOk, isSafeExternalUrl } from "../domain/linkAudit";
import type { HeadCheckResult, LinkProber } from "../application/ports";

const TIMEOUT_MS = 8000;
const UA = "bo3dinhduong-link-checker/1.0 (+https://bo3dinhduong.duyvo.win)";

/** Kiểm tra đường dẫn bằng HTTP HEAD (có phòng vệ SSRF, timeout 8s; dự phòng GET khi máy chủ chặn HEAD bằng 405). */
export class FetchLinkProber implements LinkProber {
  async head(url: string): Promise<HeadCheckResult> {
    if (!isSafeExternalUrl(url)) {
      return { statusCode: null, ok: false, error: "URL không hợp lệ hoặc bị chặn" };
    }
    try {
      let res = await fetch(url, {
        method: "HEAD",
        redirect: "follow",
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { "User-Agent": UA },
      });
      if (res.status === 405) {
        res = await fetch(url, {
          method: "GET",
          redirect: "follow",
          signal: AbortSignal.timeout(TIMEOUT_MS),
          headers: { "User-Agent": UA },
        });
        await res.body?.cancel();
      }
      const ok = isHttpStatusOk(res.status);
      return {
        statusCode: res.status,
        ok,
        error: ok ? "" : `HTTP ${res.status}`,
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return { statusCode: null, ok: false, error: msg.slice(0, 200) };
    }
  }
}
