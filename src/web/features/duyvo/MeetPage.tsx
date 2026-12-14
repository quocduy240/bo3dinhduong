// src/web/features/duyvo/MeetPage.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { CONTACT_TOPICS, type ContactChallengeDto, type ContactRevealDto, type ContactTopic } from "@shared/duyvo";
import { api, ApiFailure, track } from "../../shared/api/client";
import { useSeo } from "../../shared/hooks/useSeo";
import { usePublicSettings } from "../../shared/hooks/usePublicSettings";
import { ConsultButton } from "../../shared/ui/ConsultButton";

const STEPS = ["Chọn chủ đề", "Mô tả nhu cầu", "Trả lời câu hỏi xác thực", "Nhận Zalo và email của Duy Vo"] as const;

/**
 * Giao lưu với Duy Vo. Zalo và email KHÔNG có trong mã trang: chỉ máy chủ trả về
 * sau khi người đọc qua đủ bước xác thực (mô tả nhu cầu, câu hỏi, thời gian điền, đồng ý).
 */
export function MeetPage() {
  useSeo("Giao lưu với Duy Vo", "Giao lưu, chia sẻ kinh nghiệm chăm sóc sức khoẻ chủ động qua ăn uống và lối sống cùng Duy Vo.");
  const s = usePublicSettings();
  const [challenge, setChallenge] = useState<ContactChallengeDto | null>(null);
  const [form, setForm] = useState({ name: "", topic: "an-uong" as ContactTopic, message: "", answer: "", consent: false, website: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<ContactRevealDto | null>(null);
  const started = useRef(false);

  const loadChallenge = useCallback(async () => {
    try { setChallenge(await api<ContactChallengeDto>("/contact/challenge")); }
    catch (e) { setErr((e as Error).message); }
  }, []);
  useEffect(() => { if (s?.contact.enabled && !started.current) { started.current = true; void loadChallenge(); } }, [s?.contact.enabled, loadChallenge]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const len = form.message.trim().length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setBusy(true); setErr("");
    try {
      const r = await api<ContactRevealDto>("/contact/reveal", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, challengeId: challenge.id }),
      });
      setResult(r);
      track("contact_reveal", form.topic);
    } catch (e2) {
      setErr((e2 as Error).message);
      // Câu hỏi chỉ dùng một lần: lấy câu mới để thử lại
      if (e2 instanceof ApiFailure && e2.status !== 429) { set("answer", ""); void loadChallenge(); }
    } finally { setBusy(false); }
  };

  const copyMessage = () => { try { void navigator.clipboard?.writeText(form.message.trim()); } catch { /* bỏ qua */ } };

  if (!s) return <main className="mx-auto max-w-3xl p-8 text-soft">Đang tải…</main>;
  if (!s.contact.enabled) return <main className="mx-auto max-w-3xl p-8"><h1 className="text-2xl font-extrabold text-deep">Mục giao lưu đang tạm đóng</h1><p className="mt-2 text-soft">Bạn vẫn có thể hỏi về sản phẩm tại Thực Dưỡng Phúc Thọ.</p><ConsultButton medium="giao-luu-dong" className="mt-4" /></main>;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-4">
        <img src="/media/img/duy-vo-chan-dung.jpg" alt="Duy Vo" width="320" height="320" decoding="async" className="h-20 w-20 rounded-full object-cover ring-4 ring-white shadow" />
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-leaf">Giao lưu</p>
          <h1 className="text-3xl font-extrabold leading-tight text-deep">Giao lưu với Duy Vo</h1>
        </div>
      </div>
      <p className="mt-5 text-lg text-soft">{s.contact.intro}</p>
      <p className="mt-3 rounded-2xl bg-sun/25 p-3 text-sm text-deep">Đây là chia sẻ kinh nghiệm, không phải khám chữa bệnh. Đang điều trị thì hỏi bác sĩ của bạn; trường hợp khẩn cấp hãy gọi 115.</p>

      <ol className="mt-6 grid gap-2 sm:grid-cols-4">
        {STEPS.map((t, i) => <li key={t} className="rounded-2xl bg-panel p-3 text-sm"><b className="block text-leaf">Bước {i + 1}</b><span className="text-deep">{t}</span></li>)}
      </ol>

      {result ? (
        <section className="mt-8 rounded-3xl border-2 border-leaf/40 bg-white p-6" aria-live="polite">
          <p className="text-xl font-extrabold text-deep">Cảm ơn bạn! Đây là liên hệ của Duy Vo</p>
          <p className="mt-1 text-soft">Nhu cầu của bạn đã được ghi lại. Khi nhắn Zalo, bạn dán lại nội dung vừa viết để Duy Vo nắm nhanh.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {result.zalo && <a href={`https://zalo.me/${result.zalo}`} target="_blank" rel="noopener" onClick={() => { copyMessage(); track("zalo_open", `duyvo:${form.topic}`); }}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0068ff] px-5 py-3 font-bold text-white"><b className="rounded bg-white px-1 text-[11px] leading-4 text-[#0068ff]">Zalo</b>Nhắn Zalo Duy Vo</a>}
            {result.email && <a href={`mailto:${result.email}?subject=${encodeURIComponent(`Giao lưu: ${CONTACT_TOPICS[form.topic]}`)}&body=${encodeURIComponent(form.message.trim())}`}
              className="inline-flex items-center justify-center rounded-full border border-deep/20 px-5 py-3 font-bold text-deep">Gửi email</a>}
          </div>
          <p className="mt-3 text-sm text-soft">Zalo: <b className="text-deep">{result.zalo}</b> · Email: <b className="break-all text-deep">{result.email}</b></p>
        </section>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-5 rounded-3xl border border-black/10 bg-white p-5" noValidate>
          <fieldset>
            <legend className="font-bold text-deep">1. Bạn muốn giao lưu về chủ đề nào?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(CONTACT_TOPICS) as ContactTopic[]).map((k) => (
                <button type="button" key={k} onClick={() => set("topic", k)} aria-pressed={form.topic === k}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ${form.topic === k ? "bg-deep text-white" : "bg-panel text-deep"}`}>{CONTACT_TOPICS[k]}</button>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="font-bold text-deep">2. Tên của bạn</span>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={60} autoComplete="name" required
              className="mt-1 block w-full rounded-xl border border-black/10 px-3 py-2.5" />
          </label>
          <label className="block">
            <span className="font-bold text-deep">Bạn đang quan tâm điều gì? Mô tả ngắn gọn</span>
            <textarea value={form.message} onChange={(e) => set("message", e.target.value)} rows={5} maxLength={1000} required
              placeholder="Ví dụ: Gia đình tôi 4 người, muốn bắt đầu ăn thực dưỡng nhẹ nhàng nhưng chưa biết sắp xếp bữa sáng thế nào…"
              className="mt-1 block w-full rounded-xl border border-black/10 px-3 py-2.5" />
            <span className={`text-xs ${len >= 30 ? "text-leaf" : "text-soft"}`}>{len >= 30 ? "Đủ rõ rồi" : `Viết thêm ${30 - len} ký tự để Duy Vo hiểu nhu cầu`}</span>
          </label>
          {/* Ô bẫy cho máy tự động: người thật không thấy, không điền */}
          <label aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} /></label>
          <label className="block">
            <span className="font-bold text-deep">3. Câu hỏi xác thực</span>
            <span className="mt-1 block text-[15px] text-deep">{challenge?.question ?? "Đang tải câu hỏi…"}</span>
            <input value={form.answer} onChange={(e) => set("answer", e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" required
              className="mt-1 block w-32 rounded-xl border border-black/10 px-3 py-2.5" />
          </label>
          <label className="flex items-start gap-2 text-sm text-soft">
            <input type="checkbox" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-1" />
            <span>Tôi đồng ý gửi tên và nội dung trên cho Duy Vo để được giao lưu, phản hồi.</span>
          </label>
          {err && <p role="alert" className="rounded-xl bg-[#fde8e3] p-3 text-sm text-[#8a2a12]">{err}</p>}
          <button disabled={busy || !challenge} className="w-full rounded-full bg-deep px-6 py-3 font-bold text-white disabled:opacity-60">
            {busy ? "Đang xác thực…" : "4. Xác thực và xem liên hệ Duy Vo"}
          </button>
        </form>
      )}

      <div className="mt-8 rounded-3xl bg-panel p-5 text-[15px]">
        <b className="text-deep">Cần hỏi về sản phẩm, giá, cách dùng bộ 3?</b>
        <p className="mt-1 text-soft">Tư vấn viên Thực Dưỡng Phúc Thọ trả lời nhanh hơn.</p>
        <ConsultButton medium="giao-luu" className="mt-3" />
      </div>
      <p className="mt-6 text-sm text-soft">Muốn đồng hành cùng Duy Vo? <Link to="/tai-tro" className="font-bold text-leaf underline">Xem trang tài trợ</Link></p>
    </main>
  );
}
