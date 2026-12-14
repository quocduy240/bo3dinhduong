import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  PRODUCT_LABELS,
  buildProtocolPlan,
  type PlannerExperience,
  type PlannerProduct,
  type PlannerRoutine,
  type ProtocolPlan,
  type SafetyFlag,
} from "@shared/protocolPlanner";
import { track } from "../../shared/api/client";
import { useSeo } from "../../shared/hooks/useSeo";
import { ConsultButton } from "../../shared/ui/ConsultButton";

const ROUTINE_OPTIONS: { id: PlannerRoutine; label: string; desc: string }[] = [
  { id: "busy-morning", label: "Sáng bận đi làm", desc: "Pha nhanh 1 bình trong 2 phút, uống tảo viên buổi trưa." },
  { id: "home", label: "Chủ động ở nhà", desc: "Tách ly sáng – xế chiều nhẹ bụng, chia tảo làm 2 lần." },
  { id: "travel", label: "Hay đi công tác", desc: "Chiết gọn mang theo bình lắc, bù rau ngày ăn ngoài." },
];

const SAFETY_OPTIONS: { id: SafetyFlag; label: string; sub: string }[] = [
  { id: "anticoagulant", label: "Đang dùng thuốc chống đông máu", sub: "Ví dụ Warfarin hoặc thuốc nhạy vitamin K" },
  { id: "pregnant", label: "Đang mang thai hoặc cho con bú", sub: "Cần đối chiếu thành phần với bác sĩ sản khoa" },
  { id: "autoimmune", label: "Bệnh tự miễn hoặc đang điều trị bệnh nền", sub: "Gan, thận, huyết áp hoặc dùng thuốc kê đơn" },
  { id: "gluten", label: "Nhạy cảm gluten / Celiac", sub: "Cần kiểm tra nhãn Gluten-Free" },
  { id: "vegan", label: "Ăn chay trường", sub: "Cần lưu ý nguồn Vitamin B12 ngoài tảo" },
];

/** Vẽ thẻ lịch cá nhân hoá 1080px lên Canvas HTML5 để tải PNG lưu điện thoại (không cần thư viện ngoài). */
function downloadProtocolCardPng(plan: ProtocolPlan) {
  const width = 1080;
  const padding = 64;
  const lineH = 34;

  // Ước lượng chiều cao nội dung
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 1480;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const wrapLines = (text: string, maxW: number, font: string): string[] => {
    ctx.font = font;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxW && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  // Nền giấy ấm biên tập
  ctx.fillStyle = "#FBF9F5";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Dải tiêu đề trên
  ctx.fillStyle = "#16452A";
  ctx.fillRect(0, 0, canvas.width, 190);
  ctx.fillStyle = "#F2C94C";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("CHĂM SÓC SỨC KHOẺ CHỦ ĐỘNG · BO3DINHDUONG.DUYVO.WIN", padding, 74);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.fillText("Lịch dùng Bộ 3 dinh dưỡng xanh", padding, 134);

  let y = 248;
  const contentW = width - padding * 2;

  if (plan.consultDoctorRequired) {
    ctx.fillStyle = "#FFF1EC";
    ctx.strokeStyle = "#C2410C";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padding, y - 34, contentW, 128, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#9A3412";
    ctx.font = "800 24px system-ui, -apple-system, sans-serif";
    ctx.fillText("LƯU Ý AN TOÀN: CẦN HỎI Ý KIẾN BÁC SĨ TRƯỚC KHI DÙNG", padding + 24, y + 6);
    const warnLines = wrapLines(
      plan.safetyAlerts
        .filter((a) => a.severity === "consult-doctor")
        .map((a) => a.title)
        .join(" · "),
      contentW - 48,
      "500 21px system-ui, -apple-system, sans-serif",
    );
    ctx.fillStyle = "#57534E";
    warnLines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, padding + 24, y + 42 + idx * 28));
    y += 140;
  }

  // Lịch trong ngày
  ctx.fillStyle = "#3A8A27";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("01 · NHỊP DÙNG HẰNG NGÀY", padding, y);
  y += 34;

  for (const slot of plan.dailySlots) {
    const itemLines = slot.items.flatMap((it) =>
      wrapLines(`• ${it}`, contentW - 48, "500 22px system-ui, -apple-system, sans-serif"),
    );
    const boxH = 88 + itemLines.length * 30;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "rgba(22,69,42,0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padding, y, contentW, boxH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#3A8A27";
    ctx.font = "700 19px system-ui, -apple-system, sans-serif";
    ctx.fillText(slot.timeLabel, padding + 24, y + 34);
    ctx.fillStyle = "#16452A";
    ctx.font = "800 25px system-ui, -apple-system, sans-serif";
    ctx.fillText(slot.title, padding + 24, y + 66);

    ctx.fillStyle = "#292524";
    ctx.font = "500 22px system-ui, -apple-system, sans-serif";
    itemLines.forEach((ln, idx) => ctx.fillText(ln, padding + 24, y + 100 + idx * 30));
    y += boxH + 18;
  }

  // Lộ trình làm quen
  y += 14;
  ctx.fillStyle = "#3A8A27";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("02 · LỘ TRÌNH LÀM QUEN & DUY TRÌ", padding, y);
  y += 32;

  for (const ph of plan.weekOneRamp) {
    const dLines = wrapLines(ph.detail, contentW - 48, "500 20px system-ui, -apple-system, sans-serif");
    ctx.fillStyle = "#16452A";
    ctx.font = "800 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${ph.days} — ${ph.title}`, padding + 12, y + 22);
    ctx.fillStyle = "#44403C";
    ctx.font = "500 20px system-ui, -apple-system, sans-serif";
    dLines.slice(0, 3).forEach((ln, idx) => ctx.fillText(ln, padding + 12, y + 52 + idx * 28));
    y += 58 + Math.min(3, dLines.length) * 28;
  }

  // Chân thẻ miễn trừ
  const footerY = Math.max(y + 24, 1360);
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.beginPath();
  ctx.moveTo(padding, footerY);
  ctx.lineTo(width - padding, footerY);
  ctx.stroke();

  ctx.fillStyle = "#57534E";
  ctx.font = "500 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    "Thực phẩm bổ sung không phải là thuốc, không thay thế thuốc chữa bệnh và bữa ăn nhiều rau tươi.",
    padding,
    footerY + lineH,
  );
  ctx.fillText(
    "Biên soạn bởi Duy Vo · Lưu lịch này trên điện thoại hoặc in dán tủ lạnh để theo dõi đều đặn.",
    padding,
    footerY + lineH * 2,
  );

  const link = document.createElement("a");
  link.download = "lich-dung-bo-3-dinh-duong.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function ProtocolPlannerPage() {
  useSeo(
    "Lập lịch Bộ 3 & Kiểm tra an toàn 60 giây",
    "Chọn thói quen sinh hoạt, sản phẩm đang có và lưu ý sức khoẻ để nhận ngay lịch làm quen 7 ngày, lịch uống hằng ngày và thẻ ảnh tải về điện thoại.",
  );

  const [experience, setExperience] = useState<PlannerExperience>("new");
  const [routine, setRoutine] = useState<PlannerRoutine>("busy-morning");
  const [products, setProducts] = useState<PlannerProduct[]>(["greens", "co", "tao"]);
  const [safetyFlags, setSafetyFlags] = useState<SafetyFlag[]>([]);
  const [copied, setCopied] = useState(false);

  const plan = useMemo(
    () => buildProtocolPlan({ experience, routine, products, safetyFlags }),
    [experience, routine, products, safetyFlags],
  );

  const toggleProduct = (p: PlannerProduct) => {
    setProducts((cur) => {
      if (cur.includes(p)) {
        if (cur.length === 1) return cur; // Luôn giữ ít nhất 1 sản phẩm
        return cur.filter((x) => x !== p);
      }
      return [...cur, p];
    });
  };

  const toggleSafety = (flag: SafetyFlag) => {
    setSafetyFlags((cur) => (cur.includes(flag) ? cur.filter((x) => x !== flag) : [...cur, flag]));
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(plan.summaryText);
      setCopied(true);
      track("planner_complete", `copy:${experience}:${routine}`);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* bỏ qua nếu trình duyệt không hỗ trợ */
    }
  };

  const handleDownloadPng = () => {
    downloadProtocolCardPng(plan);
    track("planner_complete", `png:${experience}:${routine}`);
  };

  return (
    <main className="pb-16">
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:pt-10">
        <div className="max-w-2xl border-b border-black/10 pb-6">
          <p className="text-xs font-bold tracking-wider text-leaf">
            Công cụ thực hành · Theo nhãn gốc &amp; nguyên tắc an toàn
          </p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-deep [text-wrap:balance] sm:text-4xl">
            Lập lịch Bộ 3 &amp; Kiểm tra an toàn trong 60 giây
          </h1>
          <p className="mt-2.5 text-[16px] leading-relaxed text-soft">
            Chọn đúng hoàn cảnh sinh hoạt và các lưu ý sức khoẻ của bạn. Hệ thống lập ngay lịch làm quen 7 ngày, giờ uống hằng ngày và xuất thẻ ảnh PNG lưu sẵn trong điện thoại.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-8 max-w-6xl px-4">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* CỘT TRÁI: 4 BƯỚC CHỌN NHANH */}
          <div className="space-y-6 lg:col-span-5">
            {/* Bước 1 */}
            <div className="rounded-2xl border border-black/10 bg-white p-5">
              <p className="text-xs font-bold text-leaf">01 · Kinh nghiệm sử dụng</p>
              <h2 className="mt-1 text-base font-extrabold text-deep">Bạn đã từng dùng Bộ 3 chưa?</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(
                  [
                    ["new", "Mới bắt đầu", "Cần lịch làm quen 7 ngày"],
                    ["regular", "Đã quen dùng", "Cần lịch duy trì đều đặn"],
                  ] as const
                ).map(([val, label, sub]) => {
                  const active = experience === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setExperience(val)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active ? "border-deep bg-panel" : "border-black/10 bg-paper hover:border-deep/35"
                      }`}
                    >
                      <b className="block text-sm text-deep">{label}</b>
                      <span className="mt-0.5 block text-xs text-soft">{sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bước 2 */}
            <div className="rounded-2xl border border-black/10 bg-white p-5">
              <p className="text-xs font-bold text-leaf">02 · Sản phẩm bạn dự định dùng</p>
              <h2 className="mt-1 text-base font-extrabold text-deep">Chọn 1, 2 hoặc đủ Bộ 3</h2>
              <div className="mt-3 space-y-2">
                {(["greens", "co", "tao"] as PlannerProduct[]).map((p) => {
                  const checked = products.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleProduct(p)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                        checked ? "border-deep bg-panel" : "border-black/10 bg-paper hover:border-deep/35"
                      }`}
                    >
                      <span>
                        <b className="block text-sm text-deep">{PRODUCT_LABELS[p].name}</b>
                        <span className="text-xs text-soft">Liều chuẩn: {PRODUCT_LABELS[p].fullDose}</span>
                      </span>
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-extrabold ${
                          checked ? "bg-deep text-white" : "border border-black/20 bg-white text-transparent"
                        }`}
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bước 3 */}
            <div className="rounded-2xl border border-black/10 bg-white p-5">
              <p className="text-xs font-bold text-leaf">03 · Nhịp sinh hoạt hằng ngày</p>
              <h2 className="mt-1 text-base font-extrabold text-deep">Lịch làm việc nào giống bạn nhất?</h2>
              <div className="mt-3 space-y-2">
                {ROUTINE_OPTIONS.map((opt) => {
                  const active = routine === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRoutine(opt.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        active ? "border-deep bg-panel" : "border-black/10 bg-paper hover:border-deep/35"
                      }`}
                    >
                      <b className="block text-sm text-deep">{opt.label}</b>
                      <span className="mt-0.5 block text-xs text-soft">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bước 4 */}
            <div className="rounded-2xl border border-black/10 bg-white p-5">
              <p className="text-xs font-bold text-leaf">04 · Sàng lọc lưu ý an toàn</p>
              <h2 className="mt-1 text-base font-extrabold text-deep">Bạn có thuộc nhóm nào dưới đây không?</h2>
              <p className="mt-1 text-xs text-soft">Chọn tất cả mục đúng với tình trạng hiện tại (hoặc để trống nếu không có).</p>
              <div className="mt-3 space-y-2">
                {SAFETY_OPTIONS.map((opt) => {
                  const checked = safetyFlags.includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        checked ? "border-[#b45309] bg-[#fff7ed]" : "border-black/10 bg-paper hover:border-deep/30"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSafety(opt.id)}
                        className="mt-0.5 h-4 w-4 accent-[#b45309]"
                      />
                      <span className="min-w-0">
                        <b className="block text-sm text-deep">{opt.label}</b>
                        <span className="text-xs text-soft">{opt.sub}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: KẾT QUẢ LỊCH CÁ NHÂN HOÁ TRỰC TIẾP */}
          <div className="space-y-6 lg:sticky lg:top-20 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/8 bg-[#16452A] px-5 py-4 text-white">
                <div>
                  <p className="text-xs font-semibold text-[#F2C94C]">Lịch đề xuất theo lựa chọn của bạn</p>
                  <h2 className="mt-0.5 text-xl font-extrabold">
                    {experience === "new" ? "Lộ trình làm quen 7 ngày & lịch ngày" : "Lịch duy trì hằng ngày"}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="whitespace-nowrap rounded-lg bg-[#F2C94C] px-3.5 py-2 text-[#16452A] transition hover:brightness-105"
                  >
                    Tải thẻ lịch PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopySummary()}
                    className="whitespace-nowrap rounded-lg border border-white/25 px-3 py-2 text-white transition hover:bg-white/10"
                  >
                    {copied ? "Đã chép tóm tắt" : "Chép tóm tắt"}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="hidden whitespace-nowrap rounded-lg border border-white/25 px-3 py-2 text-white transition hover:bg-white/10 sm:inline-flex"
                  >
                    In 1 trang
                  </button>
                </div>
              </div>

              <div className="space-y-6 p-5 sm:p-6">
                {/* Cảnh báo an toàn nếu người dùng tick cờ */}
                {plan.safetyAlerts.length > 0 && (
                  <div className="space-y-2.5">
                    {plan.safetyAlerts.map((alert) => (
                      <div
                        key={alert.flag}
                        className={`rounded-xl border p-4 text-sm ${
                          alert.severity === "consult-doctor"
                            ? "border-[#c2410c]/35 bg-[#fff1ec] text-[#7c2d12]"
                            : "border-[#b45309]/25 bg-[#fffbeb] text-[#78350f]"
                        }`}
                      >
                        <p className="font-extrabold">
                          {alert.severity === "consult-doctor" ? "Cần hỏi bác sĩ trước: " : "Lưu ý bổ sung: "}
                          {alert.title}
                        </p>
                        <p className="mt-1 leading-relaxed">{alert.detail}</p>
                        <Link
                          to={alert.articleTo}
                          className="mt-2 inline-block text-xs font-bold underline underline-offset-4"
                        >
                          {alert.articleLabel} →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}

                {/* Khung giờ trong ngày */}
                <div>
                  <h3 className="text-sm font-extrabold text-deep">1. Sắp xếp theo nhịp sinh hoạt hằng ngày</h3>
                  <ol className="mt-3 space-y-3">
                    {plan.dailySlots.map((slot, idx) => (
                      <li
                        key={slot.title}
                        className="rounded-xl border border-black/10 bg-[#FBF9F5] p-4"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-leaf tabular-nums">
                            0{idx + 1} · {slot.timeLabel}
                          </span>
                        </div>
                        <b className="mt-1 block text-base text-deep">{slot.title}</b>
                        <ul className="mt-2 space-y-1 text-sm text-ink/90">
                          {slot.items.map((it, i) => (
                            <li key={i} className="flex gap-2">
                              <span aria-hidden="true" className="text-leaf">·</span>
                              <span>{it}</span>
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 border-t border-black/6 pt-2 text-xs text-soft">
                          Mẹo thực hành: {slot.tip}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Lộ trình 7 ngày làm quen */}
                <div>
                  <h3 className="text-sm font-extrabold text-deep">
                    2. {experience === "new" ? "Lộ trình 7 ngày đầu làm quen êm ái" : "Nhịp duy trì lâu dài"}
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {plan.weekOneRamp.map((ph) => (
                      <div
                        key={ph.days}
                        className={`rounded-xl border border-black/10 bg-white p-3.5 ${
                          plan.weekOneRamp.length === 1 ? "sm:col-span-3" : ""
                        }`}
                      >
                        <p className="text-xs font-bold text-leaf">{ph.days}</p>
                        <b className="mt-0.5 block text-sm text-deep">{ph.title}</b>
                        <p className="mt-1 text-xs leading-relaxed text-soft">{ph.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Nguyên tắc bảo quản & tuân thủ */}
                <div className="rounded-xl bg-panel/60 p-4 text-xs leading-relaxed text-ink/85">
                  <b className="block text-sm text-deep">Nguyên tắc cốt lõi khi sử dụng</b>
                  <ul className="mt-2 space-y-1">
                    {plan.generalRules.map((rule) => (
                      <li key={rule} className="flex gap-2">
                        <span aria-hidden="true" className="text-leaf">·</span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Hành động tiếp theo (tuân thủ nghiêm ngặt healthSensitive) */}
                <div className="flex flex-col gap-3 border-t border-black/8 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-soft">
                    {plan.consultDoctorRequired ? (
                      <span>Bạn có thể chép bản tóm tắt ở trên để trao đổi cùng bác sĩ hoặc chuyên viên dinh dưỡng.</span>
                    ) : (
                      <span>Cần tư vấn thêm cách chọn mẫu bao bì thật hoặc ghép liều theo thể trạng?</span>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <ConsultButton
                      medium="protocol-planner"
                      healthSensitive={plan.consultDoctorRequired}
                      label={plan.consultDoctorRequired ? "Xin thực đơn thực dưỡng" : "Nhờ tư vấn thêm"}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-leaf">
              <Link to="/bai-viet/huong-dan-dung-bo-3" className="underline-offset-4 hover:underline">
                Đọc bài chi tiết: Hướng dẫn dùng Bộ 3 mỗi ngày →
              </Link>
              <Link to="/so-do" className="underline-offset-4 hover:underline">
                Xem kho sơ đồ &amp; Infographic →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
