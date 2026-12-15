import type { ApiError } from "@shared/contracts";

/** Lớp gọi API duy nhất của giao diện: thêm header, xử lý lỗi, huỷ khi rời trang. */
export class ApiFailure extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const signal =
    init?.signal ??
    (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(15_000)
      : undefined);
  const res = await fetch(`/api${path}`, {
    ...init,
    signal,
    headers: { Accept: "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiFailure(res.status, body?.error.message ?? "Không tải được dữ liệu");
  }
  return res.json() as Promise<T>;
}

/** Ghi sự kiện đo lường (không cookie). Dùng sendBeacon để không làm chậm thao tác. */
export function track(
  name:
    | "page_view"
    | "consult_click"
    | "consult_intent"
    | "zalo_open"
    | "copy_question"
    | "sponsor_copy"
    | "contact_reveal"
    | "call_click"
    | "video_play"
    | "read_depth"
    | "search"
    | "planner_complete"
    | "authenticity_check",
  label = "",
  value = 0,
) {
  const body = JSON.stringify({ name, path: location.pathname, label, value });
  if (!navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }))) {
    fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  }
}
