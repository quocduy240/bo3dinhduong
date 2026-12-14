// src/web/features/admin/DuyVoPanel.tsx
import { useEffect, useState, type ReactNode } from "react";
import { CONTACT_TOPICS, type ContactRequestDto, type DuyVoSettings, type SponsorVideo } from "@shared/duyvo";
import { parseChapters, parseExpanded, youtubeId } from "@shared/videoChapters";

type ApiCall = <T>(path: string, init?: RequestInit) => Promise<T>;

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex items-center gap-2 text-sm font-bold text-deep">
      <span className={`relative h-6 w-11 rounded-full transition ${on ? "bg-leaf" : "bg-black/20"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
      </span>
      {label}: {on ? "Bật" : "Tắt"}
    </button>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="font-semibold text-deep">{label}</span>
      {children}
      {hint && <span className="mt-0.5 block text-xs text-soft">{hint}</span>}
    </label>
  );
}
const input = "mt-1 block w-full rounded-xl border border-black/10 bg-white px-3 py-2";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-3 rounded-3xl border border-black/10 bg-white p-4 shadow-sm"><h2 className="text-base font-extrabold text-deep">{title}</h2>{children}</section>;
}

/** Tab "Duy Vo" trong /admin: dấu ấn ảnh, tài trợ, giao lưu (bật/tắt, sửa thông tin) và danh sách yêu cầu giao lưu. */
export function DuyVoPanel({ apiCall }: { apiCall: ApiCall }) {
  const [s, setS] = useState<DuyVoSettings | null>(null);
  const [reqs, setReqs] = useState<ContactRequestDto[]>([]);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [settings, list] = await Promise.all([apiCall<DuyVoSettings>("/admin/settings"), apiCall<ContactRequestDto[]>("/admin/contact-requests")]);
        setS(settings); setReqs(list);
      } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    })();
  }, [apiCall]);

  if (!s) return <p className="p-4 text-soft">{msg?.text ?? "Đang tải cài đặt…"}</p>;

  const up = <K extends "watermark" | "sponsor" | "contact" | "videos">(k: K, patch: Partial<DuyVoSettings[K]>) => setS({ ...s, [k]: { ...s[k], ...patch } });

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const { updatedAt: _ignored, ...body } = s;
      const saved = await apiCall<DuyVoSettings>("/admin/settings", { method: "PUT", body: JSON.stringify(body) });
      setS(saved);
      setMsg({ kind: "ok", text: "Đã lưu. Trang công khai cập nhật trong tối đa 5 phút." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
    finally { setSaving(false); }
  };

  const remove = async (id: number) => {
    if (!confirm("Xoá vĩnh viễn yêu cầu giao lưu này?")) return;
    try { await apiCall(`/admin/contact-requests/${id}`, { method: "DELETE" }); setReqs((r) => r.filter((x) => x.id !== id)); }
    catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
  };

  return (
    <div className="space-y-5">
      <Card title="Dấu ấn Duy Vo trên ảnh">
        <Toggle on={s.watermark.enabled} onChange={(v) => up("watermark", { enabled: v })} label="Hiện dấu ấn" />
        <Field label="Chữ dấu ấn" hint="Hiện ở góc dưới phải mọi ảnh trong bài và ảnh sản phẩm trang chủ (lớp chữ, không sửa ảnh gốc).">
          <input className={input} value={s.watermark.text} maxLength={30} onChange={(e) => up("watermark", { text: e.target.value })} />
        </Field>
        <Toggle on={s.watermark.burnInUploads} onChange={(v) => up("watermark", { burnInUploads: v })} label="In dấu ấn vào ảnh mới tải lên" />
        <p className="text-xs text-soft">Khi bật, ảnh tải lên từ trình soạn thảo được in chữ trực tiếp, nên ảnh bị tải về hay chia sẻ đi vẫn giữ dấu ấn.</p>
      </Card>

      <Card title="Tài trợ Duy Vo (trang /tai-tro)">
        <Toggle on={s.sponsor.enabled} onChange={(v) => up("sponsor", { enabled: v })} label="Mục tài trợ" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Ngân hàng"><input className={input} value={s.sponsor.bankName} onChange={(e) => up("sponsor", { bankName: e.target.value })} /></Field>
          <Field label="Mã BIN ngân hàng" hint="Vietcombank 970436 (dùng để tạo mã VietQR)"><input className={input} inputMode="numeric" value={s.sponsor.bankBin} onChange={(e) => up("sponsor", { bankBin: e.target.value })} /></Field>
          <Field label="Chủ tài khoản"><input className={input} value={s.sponsor.accountName} onChange={(e) => up("sponsor", { accountName: e.target.value })} /></Field>
          <Field label="Số tài khoản"><input className={input} inputMode="numeric" value={s.sponsor.accountNumber} onChange={(e) => up("sponsor", { accountNumber: e.target.value })} /></Field>
          <Field label="Nội dung chuyển khoản gợi ý" hint="Không dấu, tối đa 25 ký tự"><input className={input} maxLength={25} value={s.sponsor.transferNote} onChange={(e) => up("sponsor", { transferNote: e.target.value })} /></Field>
          <Field label="Email PayPal" hint="Để trống thì ẩn mục PayPal"><input className={input} type="email" value={s.sponsor.paypalEmail} onChange={(e) => up("sponsor", { paypalEmail: e.target.value })} /></Field>
        </div>
        <Field label="Lời ngỏ đầu trang tài trợ"><textarea className={input} rows={4} maxLength={1500} value={s.sponsor.message} onChange={(e) => up("sponsor", { message: e.target.value })} /></Field>
      </Card>

      <Card title="Giao lưu với Duy Vo (trang /giao-luu)">
        <Toggle on={s.contact.enabled} onChange={(v) => up("contact", { enabled: v })} label="Mục giao lưu" />
        <p className="text-xs text-soft">Zalo và email dưới đây không có trong mã trang. Người đọc chỉ thấy sau khi mô tả nhu cầu (ít nhất 30 ký tự), trả lời câu hỏi xác thực, điền đủ thời gian và đồng ý gửi thông tin. Mỗi địa chỉ IP tối đa 6 lần mỗi giờ.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Zalo Duy Vo (riêng tư)"><input className={input} inputMode="numeric" value={s.contact.zalo} onChange={(e) => up("contact", { zalo: e.target.value })} /></Field>
          <Field label="Email Duy Vo (riêng tư)"><input className={input} type="email" value={s.contact.email} onChange={(e) => up("contact", { email: e.target.value })} /></Field>
        </div>
        <Field label="Lời giới thiệu trang giao lưu"><textarea className={input} rows={3} maxLength={800} value={s.contact.intro} onChange={(e) => up("contact", { intro: e.target.value })} /></Field>
      </Card>

      <Card title="Video trên trang tài trợ">
        <Toggle on={s.videos.enabled} onChange={(v) => up("videos", { enabled: v })} label="Hiện thư viện video" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tiêu đề khối video"><input className={input} value={s.videos.heading} onChange={(e) => up("videos", { heading: e.target.value })} /></Field>
          <Field label="Lời dẫn"><input className={input} value={s.videos.intro} onChange={(e) => up("videos", { intro: e.target.value })} /></Field>
        </div>
        <Field label="Mô tả thẻ kênh YouTube"><textarea className={input} rows={2} value={s.videos.channelBlurb} onChange={(e) => up("videos", { channelBlurb: e.target.value })} /></Field>
        <VideoListEditor items={s.videos.items} onChange={(items) => up("videos", { items })} />
      </Card>

      <div className="sticky bottom-3 flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-lg backdrop-blur">
        <button type="button" onClick={() => void save()} disabled={saving} className="rounded-full bg-deep px-5 py-2.5 font-bold text-white disabled:opacity-60">{saving ? "Đang lưu…" : "Lưu cài đặt"}</button>
        {msg && <span className={`text-sm ${msg.kind === "ok" ? "text-leaf" : "text-[#b4361b]"}`}>{msg.text}</span>}
        <span className="ml-auto text-xs text-soft">Lưu lần cuối: {new Date(s.updatedAt).toLocaleString("vi-VN")}</span>
      </div>

      <Card title={`Yêu cầu giao lưu gần đây (${reqs.length})`}>
        {reqs.length === 0 ? <p className="text-sm text-soft">Chưa có yêu cầu nào.</p> : (
          <ul className="divide-y divide-black/5">
            {reqs.map((r) => (
              <li key={r.id} className="py-3 text-sm">
                <div className="flex items-center gap-2">
                  <b className="text-deep">{r.name}</b>
                  <span className="rounded-full bg-panel px-2 py-0.5 text-xs text-deep">{CONTACT_TOPICS[r.topic] ?? r.topic}</span>
                  <span className="ml-auto text-xs text-soft">{new Date(`${r.createdAt}Z`).toLocaleString("vi-VN")}</span>
                  <button type="button" onClick={() => void remove(r.id)} className="text-xs text-[#b4361b] underline">Xoá</button>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-soft">{r.message}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

const EMPTY_VIDEO: SponsorVideo = { youtubeId: "", title: "", topic: "", highlight: "", duration: "", summary: "", chaptersText: "", expandedText: "" };

/** Danh sách video: dán link YouTube, nhập mốc thời gian (dán từ mô tả YouTube) và bản mở rộng; sắp xếp thứ tự. */
function VideoListEditor({ items, onChange }: { items: SponsorVideo[]; onChange: (items: SponsorVideo[]) => void }) {
  const set = (i: number, patch: Partial<SponsorVideo>) => onChange(items.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= items.length) return;
    const next = [...items]; [next[i], next[j]] = [next[j]!, next[i]!]; onChange(next);
  };
  return (
    <div className="space-y-4">
      {items.map((v, i) => {
        const ch = parseChapters(v.chaptersText).length;
        const ex = parseExpanded(v.expandedText).length;
        return (
          <div key={`${v.youtubeId}-${i}`} className="rounded-2xl border border-black/10 bg-paper p-3">
            <div className="flex items-center gap-2">
              {v.youtubeId && <img src={`https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg`} alt="" className="h-12 w-20 rounded-lg object-cover" />}
              <b className="text-sm text-deep">Video {i + 1}</b>
              <span className="ml-auto flex gap-1">
                <button type="button" onClick={() => move(i, -1)} className="rounded-lg bg-white px-2 py-1 text-xs" aria-label="Lên">↑</button>
                <button type="button" onClick={() => move(i, 1)} className="rounded-lg bg-white px-2 py-1 text-xs" aria-label="Xuống">↓</button>
                <button type="button" onClick={() => confirm("Bỏ video này khỏi trang?") && onChange(items.filter((_, j) => j !== i))} className="rounded-lg bg-white px-2 py-1 text-xs text-[#b4361b]">Bỏ</button>
              </span>
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_8rem]">
              <Field label="Link hoặc mã video YouTube" hint={v.youtubeId ? `Mã: ${v.youtubeId}` : "Dán link youtu.be/... hoặc youtube.com/watch?v=..."}>
                <input className={input} defaultValue={v.youtubeId}
                  onBlur={(e) => { const id = youtubeId(e.target.value); if (id) { set(i, { youtubeId: id }); e.target.value = id; } }} />
              </Field>
              <Field label="Thời lượng"><input className={input} placeholder="41:10" value={v.duration} onChange={(e) => set(i, { duration: e.target.value })} /></Field>
            </div>
            <div className="mt-3 space-y-3">
              <Field label="Tiêu đề"><input className={input} value={v.title} onChange={(e) => set(i, { title: e.target.value })} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nhãn chủ đề"><input className={input} value={v.topic} onChange={(e) => set(i, { topic: e.target.value })} /></Field>
                <Field label="Dấu ấn nổi bật" hint="Ví dụ: 151K+ lượt xem · 01/11/2022"><input className={input} value={v.highlight} onChange={(e) => set(i, { highlight: e.target.value })} /></Field>
              </div>
              <Field label="Tóm tắt"><textarea className={input} rows={2} value={v.summary} onChange={(e) => set(i, { summary: e.target.value })} /></Field>
              <Field label={`Mốc thời gian (${ch} mốc)`} hint='Mỗi mốc: "06:00 | Tiêu đề | Tóm tắt một dòng". Dòng "- ..." bên dưới là ý chi tiết; "- 03:12 ..." là mốc phụ bấm được. Dán danh sách mốc từ mô tả YouTube cũng được.'>
                <textarea className={`${input} font-mono text-[13px]`} rows={10} value={v.chaptersText} onChange={(e) => set(i, { chaptersText: e.target.value })} />
              </Field>
              <Field label={`Bản mở rộng nội dung (${ex} mục)`} hint='Dòng "## Tiêu đề" mở một mục; các đoạn cách nhau một dòng trống.'>
                <textarea className={input} rows={6} value={v.expandedText} onChange={(e) => set(i, { expandedText: e.target.value })} />
              </Field>
            </div>
          </div>
        );
      })}
      {items.length < 12 && (
        <button type="button" onClick={() => onChange([...items, { ...EMPTY_VIDEO }])} className="rounded-full border border-deep/20 px-4 py-2 text-sm font-bold text-deep">+ Thêm video</button>
      )}
    </div>
  );
}
