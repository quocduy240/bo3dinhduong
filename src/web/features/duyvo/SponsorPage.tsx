// src/web/features/duyvo/SponsorPage.tsx
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { renderSVG } from "uqr";
import { buildVietQr } from "@shared/vietqr";
import { useSeo } from "../../shared/hooks/useSeo";
import { usePublicSettings } from "../../shared/hooks/usePublicSettings";
import { track } from "../../shared/api/client";
import { VideoShowcase } from "./VideoShowcase";

const AMOUNTS = [50_000, 100_000, 200_000, 500_000] as const;
const fmt = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

function CopyRow({ label, value, event }: { label: string; value: string; event: string }) {
  const [done, setDone] = useState(false);
  const copy = () => {
    try { void navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); }); } catch { /* trình duyệt cũ */ }
    track("sponsor_copy", event);
  };
  return (
    <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2.5 last:border-0">
      <span className="min-w-0"><span className="block text-xs text-soft">{label}</span><b className="block break-all text-deep">{value}</b></span>
      <button type="button" onClick={copy} className="shrink-0 rounded-full border border-deep/20 px-3 py-1.5 text-xs font-bold text-deep hover:bg-panel">{done ? "Đã chép" : "Chép"}</button>
    </div>
  );
}

const HELPS = [
  ["Trải nghiệm thực tế", "Thời gian tự thể nghiệm chế độ ăn, lối sống, sản phẩm trước khi chia sẻ, để mọi lời khuyên đều từ trải nghiệm thật."],
  ["Nghiên cứu, kiểm chứng", "Đọc và đối chiếu nghiên cứu khoa học, sách của chuyên gia đông tây y, ghi rõ nguồn và mức bằng chứng."],
  ["Chia sẻ cho cộng đồng", "Bài viết, video miễn phí đến người Việt khắp cả nước và trên thế giới, giúp nhiều gia đình chủ động chăm sóc sức khoẻ."],
] as const;

/** Trang tài trợ Duy Vo: chuyển khoản (mã VietQR tạo ngay trên máy) hoặc PayPal. Thông tin sửa trong /admin. */
export function SponsorPage() {
  useSeo("Tài trợ Duy Vo", "Đồng hành cùng Duy Vo để kiến thức chăm sóc sức khoẻ chủ động có giá trị đến với cộng đồng người Việt khắp nơi.");
  const s = usePublicSettings();
  const sp = s?.sponsor;
  const [amount, setAmount] = useState<number | null>(100_000);
  const [custom, setCustom] = useState("");

  const qr = useMemo(() => {
    if (!sp?.enabled || !sp.bankBin || !sp.accountNumber) return null;
    try {
      const payload = buildVietQr({ bankBin: sp.bankBin, accountNumber: sp.accountNumber, amount: amount ?? undefined, message: sp.transferNote });
      return renderSVG(payload, { border: 2 });
    } catch { return null; }
  }, [sp, amount]);

  if (!s) return <main className="mx-auto max-w-3xl p-8 text-soft">Đang tải…</main>;
  if (!sp?.enabled) return <main className="mx-auto max-w-3xl p-8"><h1 className="text-2xl font-extrabold text-deep">Mục tài trợ đang tạm đóng</h1><p className="mt-2 text-soft">Cảm ơn bạn đã quan tâm. <Link to="/" className="font-bold text-leaf underline">Về trang chủ</Link></p></main>;

  return (
    <main>
      <section className="bg-gradient-to-b from-panel to-paper">
        <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-10 md:grid-cols-[1.3fr_.7fr] md:py-14">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-leaf">Đồng hành cùng Duy Vo</p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight text-deep sm:text-4xl">Tài trợ để kiến thức sức khoẻ chủ động đến với nhiều người hơn</h1>
            <p className="mt-4 text-lg text-soft">{sp.message}</p>
            <a href="#cach-tai-tro" className="mt-6 inline-block rounded-full bg-deep px-6 py-3 font-bold text-white">Xem cách tài trợ ↓</a>
          </div>
          <img src="/media/img/duy-vo-chan-dung.jpg" alt="Duy Vo" width="320" height="320" fetchPriority="high" decoding="async" className="mx-auto h-48 w-48 rounded-full object-cover shadow-xl ring-8 ring-white md:h-60 md:w-60" />
        </div>
      </section>

      {s.videos.enabled && s.videos.items.length > 0 && <VideoShowcase data={s.videos} />}

      <section className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="text-2xl font-extrabold text-deep">Khoản tài trợ của bạn giúp gì</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {HELPS.map(([t, d], i) => (
            <div key={t} className="rounded-3xl border border-black/10 bg-white p-5">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-sun font-extrabold text-deep">{i + 1}</span>
              <b className="mt-3 block text-lg text-deep">{t}</b>
              <p className="mt-1 text-[15px] text-soft">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="cach-tai-tro" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-6">
        <h2 className="text-2xl font-extrabold text-deep">Cách tài trợ</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-3xl border border-black/10 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-leaf">Chuyển khoản ngân hàng</p>
            <div className="mt-3 grid gap-5 sm:grid-cols-[200px_1fr] sm:items-start">
              <div>
                {qr && <div className="mx-auto w-48 rounded-2xl border border-black/10 bg-white p-2 sm:w-full" aria-label="Mã VietQR chuyển khoản" role="img" dangerouslySetInnerHTML={{ __html: qr }} />}
                <p className="mt-2 text-center text-xs text-soft">Mở ứng dụng ngân hàng, quét mã VietQR</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-deep">Chọn số tiền (tuỳ tâm)</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {AMOUNTS.map((a) => (
                    <button key={a} type="button" onClick={() => { setAmount(a); setCustom(""); }}
                      className={`rounded-full px-3 py-1.5 text-sm font-bold ${amount === a && !custom ? "bg-deep text-white" : "bg-panel text-deep"}`}>{fmt(a)}</button>
                  ))}
                  <button type="button" onClick={() => { setAmount(null); setCustom(""); }}
                    className={`rounded-full px-3 py-1.5 text-sm font-bold ${amount === null ? "bg-deep text-white" : "bg-panel text-deep"}`}>Tự nhập trên app</button>
                </div>
                <label className="mt-3 block text-sm text-soft">Hoặc số khác (đồng):
                  <input inputMode="numeric" value={custom} placeholder="Ví dụ 300000"
                    onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 10); setCustom(v); setAmount(v ? Number(v) : null); }}
                    className="mt-1 block w-full rounded-xl border border-black/10 px-3 py-2 text-deep" />
                </label>
                <div className="mt-3">
                  <CopyRow label="Ngân hàng" value={sp.bankName} event="bank" />
                  <CopyRow label="Chủ tài khoản" value={sp.accountName} event="name" />
                  <CopyRow label="Số tài khoản" value={sp.accountNumber} event="account" />
                  {sp.transferNote && <CopyRow label="Nội dung chuyển khoản" value={sp.transferNote} event="note" />}
                </div>
              </div>
            </div>
          </div>

          {sp.paypalEmail && (
            <div className="rounded-3xl border border-black/10 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-leaf">PayPal (từ nước ngoài)</p>
              <p className="mt-2 text-[15px] text-soft">Bà con ở nước ngoài có thể gửi qua PayPal: chọn Gửi tiền, nhập email bên dưới.</p>
              <div className="mt-2"><CopyRow label="Email PayPal" value={sp.paypalEmail} event="paypal" /></div>
              <a href="https://www.paypal.com/myaccount/transfer/homepage/pay" target="_blank" rel="noopener" onClick={() => track("sponsor_copy", "paypal-open")}
                className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#0070ba] px-5 py-3 font-bold text-white hover:brightness-110">Mở PayPal để gửi</a>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-3xl bg-panel p-6 text-[15px]">
          <b className="text-deep">Cam kết minh bạch</b>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-soft">
            <li>Tài trợ là tự nguyện, không phải tiền mua hàng và không đổi lấy quyền lợi hay quảng cáo.</li>
            <li>Tài trợ không ảnh hưởng nội dung: mọi bài vẫn ghi nguồn và mức bằng chứng như <Link to="/cach-bien-soan" className="font-semibold text-leaf underline">cách biên soạn</Link> đã công bố.</li>
            <li>Kiến thức trên trang luôn miễn phí cho mọi người.</li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-12 pt-2">
        <div className="rounded-3xl bg-deep p-8 text-center text-white">
          <p className="text-2xl font-extrabold">Chân thành cảm ơn quý nhà tài trợ!</p>
          <p className="mt-2 text-[#d5ead6]">Sự đồng hành của bạn giúp kiến thức chăm sóc sức khoẻ chủ động đến với nhiều gia đình Việt hơn.</p>
          <p className="mt-4 text-xl font-extrabold tracking-wide">Duy Vo</p>
        </div>
      </section>
    </main>
  );
}
