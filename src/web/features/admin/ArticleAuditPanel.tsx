import { useState } from "react";
import type { ArticleAuditReport } from "@shared/articleAudit";

interface Props {
  report: ArticleAuditReport;
  onEnableHealthSensitive: () => void;
}

/** Bảng kiểm tra tuân thủ thực phẩm bổ sung & chuẩn SEO trực tiếp trong trình soạn thảo /admin. */
export function ArticleAuditPanel({ report, onEnableHealthSensitive }: Props) {
  const [showPasses, setShowPasses] = useState(false);

  const scoreTone =
    report.blockers.length > 0
      ? "text-[#a23b1c]"
      : report.score >= 85
        ? "text-leaf"
        : "text-[#b45a0c]";

  return (
    <section className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-leaf">Kiểm tra trước khi đăng</p>
          <h3 className="text-base font-extrabold text-deep">Tuân thủ quy định &amp; Chuẩn SEO</h3>
        </div>
        <div className="flex items-baseline gap-2">
          <span className={`text-2xl font-extrabold tabular-nums ${scoreTone}`}>{report.score}/100</span>
          <span className="text-xs font-semibold text-soft">
            {report.blockers.length} lỗi chặn · {report.warnings.length} gợi ý
          </span>
        </div>
      </div>

      {report.blockers.length > 0 && (
        <div className="mt-3 space-y-2">
          {report.blockers.map((b) => (
            <div key={b.id} className="rounded-2xl border border-[#d9822b]/40 bg-[#fff1ec] p-3 text-sm text-[#a23b1c]">
              <b className="block">⛔ {b.label}</b>
              <p className="mt-0.5 text-xs">{b.detail}</p>
            </div>
          ))}
        </div>
      )}

      {report.warnings.length > 0 && (
        <div className="mt-3 space-y-2">
          {report.warnings.map((w) => (
            <div key={w.id} className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-amber-300/60 bg-[#fff9ec] p-3 text-sm text-[#7a4b0b]">
              <div className="min-w-0 flex-1">
                <b className="block">⚠ {w.label}</b>
                <p className="mt-0.5 text-xs opacity-90">{w.detail}</p>
              </div>
              {w.action === "enable-health-sensitive" && (
                <button
                  type="button"
                  onClick={onEnableHealthSensitive}
                  className="shrink-0 whitespace-nowrap rounded-full bg-deep px-3 py-1.5 text-xs font-bold text-white"
                >
                  Bật cờ ngay
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {report.blockers.length === 0 && report.warnings.length === 0 && (
        <p className="mt-3 rounded-2xl bg-panel p-3 text-sm font-semibold text-deep">
          ✓ Bài viết đạt đầy đủ tiêu chuẩn tuân thủ và SEO cơ bản, sẵn sàng xuất bản.
        </p>
      )}

      {report.passes.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowPasses((v) => !v)}
            className="text-xs font-bold text-leaf underline"
          >
            {showPasses ? "Ẩn các tiêu chí đã đạt" : `Xem ${report.passes.length} tiêu chí đã đạt`}
          </button>
          {showPasses && (
            <ul className="mt-2 space-y-1.5 text-xs text-soft">
              {report.passes.map((p) => (
                <li key={p.id} className="flex gap-2">
                  <span className="font-bold text-leaf">✓</span>
                  <span>
                    <b className="text-ink">{p.label}:</b> {p.detail}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
