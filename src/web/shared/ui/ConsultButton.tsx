// src/web/shared/ui/ConsultButton.tsx
import { useState } from "react";
import { track } from "../api/client";
import type { ConsultIntent } from "@shared/consult";
import { ConsultSheet } from "./ConsultSheet";

/** Nút tư vấn: mở bảng chọn nhu cầu rồi sang Zalo tư vấn viên Thực Dưỡng Phúc Thọ (không có nút "Mua"). */
export function ConsultButton({ medium, className = "", label = "Hỏi tư vấn qua Zalo", healthSensitive = false, intent }: { medium: string; className?: string; label?: string; healthSensitive?: boolean; intent?: ConsultIntent }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => { setOpen(true); track("consult_click", medium); }}
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-sun px-5 py-3 font-bold text-deep shadow-sm transition hover:brightness-95 active:scale-[.98] ${className}`}
      >
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.9A8 8 0 1 1 21 12z" /></svg>
        {label}
      </button>
      {open && <ConsultSheet medium={medium} healthSensitive={healthSensitive} initialIntent={intent} onClose={() => setOpen(false)} />}
    </>
  );
}
