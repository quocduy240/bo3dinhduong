import { track } from "../api/client";
import { consultUrl } from "./config";

/** Nút hành động duy nhất của toàn trang: dẫn sang Thực Dưỡng Phúc Thọ để được tư vấn (không có nút "Mua"). */
export function ConsultButton({ medium, className = "", label = "Được tư vấn tại Thực Dưỡng Phúc Thọ" }: { medium: string; className?: string; label?: string }) {
  return (
    <a
      href={consultUrl(medium)}
      target="_blank"
      rel="noopener"
      onClick={() => track("consult_click", medium)}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-sun px-5 py-3 font-bold text-deep shadow-sm transition hover:brightness-95 active:scale-[.98] ${className}`}
    >
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.9A8 8 0 1 1 21 12z" /></svg>
      {label}
    </a>
  );
}
