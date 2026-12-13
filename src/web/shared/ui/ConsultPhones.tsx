import { track } from "../api/client";
import { CONSULT_PHONES } from "./config";

/** Gọi hoặc nhắn Zalo tư vấn viên Thực Dưỡng Phúc Thọ (bấm là mở ứng dụng trên điện thoại). */
export function ConsultPhones({ medium, tone = "dark" }: { medium: string; tone?: "dark" | "light" }) {
  const link = tone === "dark" ? "border-white/30 text-white hover:bg-white/10" : "border-deep/20 text-deep hover:bg-panel";
  const zalo = "bg-[#0068ff] text-white hover:brightness-110";
  return (
    <div className="flex flex-col gap-2">
      {CONSULT_PHONES.map((p) => (
        <div key={p.tel} className="flex flex-wrap items-center gap-2">
          <a href={`https://zalo.me/${p.tel}`} target="_blank" rel="noopener" onClick={() => track("call_click", `zalo:${medium}:${p.tel}`)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ${zalo}`}>
            <b className="rounded bg-white px-1 text-[11px] leading-4 text-[#0068ff]">Zalo</b>{p.name}
          </a>
          <a href={`tel:${p.tel}`} onClick={() => track("call_click", `tel:${medium}:${p.tel}`)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold ${link}`}>
            <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
            Gọi {p.display}
          </a>
        </div>
      ))}
    </div>
  );
}
