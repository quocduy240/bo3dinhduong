// src/web/shared/ui/ConsultSheet.tsx
import { useEffect, useState } from "react";
import { INTENTS, consultLabel, intentsFor, zaloUrl, type ConsultIntent } from "@shared/consult";
import { track } from "../api/client";
import { CONSULT_PHONES } from "./config";

/** Bảng chọn nhu cầu → chép sẵn câu hỏi → mở Zalo tư vấn viên. Zalo cá nhân không nhận nội dung qua đường dẫn nên phải chép. */
export function ConsultSheet({ medium, healthSensitive = false, initialIntent, onClose }: { medium: string; healthSensitive?: boolean; initialIntent?: ConsultIntent; onClose: () => void }) {
  const options = intentsFor({ healthSensitive });
  const [intent, setIntent] = useState<ConsultIntent | null>(initialIntent && options.includes(initialIntent) ? initialIntent : options.length === 1 ? (options[0] ?? null) : null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  const choose = (k: ConsultIntent) => { setIntent(k); track("consult_intent", consultLabel(k, medium)); };
  const copy = (text: string) => {
    try {
      void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => setCopied(false));
      track("copy_question", consultLabel(intent ?? "thuc-don", medium));
    } catch { setCopied(false); }
  };
  const def = intent ? INTENTS[intent] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose} role="dialog" aria-modal="true" aria-label="Hỏi tư vấn qua Zalo">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <b className="text-lg text-deep">{def ? def.label : "Bạn cần tư vấn về điều gì?"}</b>
          <button onClick={onClose} aria-label="Đóng" className="rounded-full p-2 text-soft hover:bg-black/5">✕</button>
        </div>

        {!def && (
          <ul className="mt-3 space-y-2">
            {options.map((k) => (
              <li key={k}><button onClick={() => choose(k)} className="w-full rounded-2xl border border-black/10 p-3 text-left hover:bg-panel">
                <b className="block text-deep">{INTENTS[k].label}</b><span className="text-sm text-soft">{INTENTS[k].hint}</span>
              </button></li>
            ))}
          </ul>
        )}

        {def && (
          <div className="mt-3">
            {def.caution && <p className="mb-3 rounded-2xl bg-sun/30 p-3 text-sm text-deep">{def.caution}</p>}
            <p className="text-sm text-soft">Câu hỏi gợi ý (sửa phần trong ngoặc khi dán vào Zalo):</p>
            <p className="mt-1 rounded-2xl bg-panel p-3 text-[15px]">{def.question}</p>
            <p className="mt-3 text-sm font-semibold text-deep">Bấm để chép câu hỏi và mở Zalo:</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {CONSULT_PHONES.map((p) => (
                <a key={p.tel} href={zaloUrl(p.tel)} target="_blank" rel="noopener"
                  onClick={() => { copy(def.question); track("zalo_open", consultLabel(intent!, `${medium}:${p.tel}`)); }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0068ff] px-3 py-3 text-sm font-bold text-white hover:brightness-110">
                  <b className="rounded bg-white px-1 text-[11px] leading-4 text-[#0068ff]">Zalo</b>{p.name}
                </a>
              ))}
            </div>
            {copied && <p className="mt-2 text-center text-sm text-leaf" role="status">Đã chép câu hỏi. Mở Zalo rồi dán vào khung chat.</p>}
            <p className="mt-3 text-center text-xs text-soft">Hoặc gọi: {CONSULT_PHONES.map((p) => <a key={p.tel} href={`tel:${p.tel}`} onClick={() => track("call_click", `tel:${medium}:${p.tel}`)} className="mx-1 font-semibold text-deep underline">{p.display}</a>)}</p>
            {options.length > 1 && <button onClick={() => { setIntent(null); setCopied(false); }} className="mt-3 w-full text-sm text-soft underline">Chọn nhu cầu khác</button>}
          </div>
        )}
      </div>
    </div>
  );
}
