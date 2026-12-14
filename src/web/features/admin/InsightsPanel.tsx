export interface AdminInsightsSnapshot {
  updatedAt: string;
  totals: {
    pageViews: number;
    consultClicks: number;
    zaloOpens: number;
    videoPlays: number;
    searches: number;
    plannerUses: number;
    authenticityChecks: number;
  };
  topPaths: { path: string; count: number }[];
  topSearches: { query: string; count: number }[];
  zeroResultSearches: { query: string; count: number }[];
}

interface Props {
  data: AdminInsightsSnapshot | null;
  loading: boolean;
  onRefresh: () => void;
  onDraftFromTopic: (query: string) => void;
}

/** Bảng tổng quan Nhu cầu độc giả & Chuyển đổi trong /admin. */
export function InsightsPanel({ data, loading, onRefresh, onDraftFromTopic }: Props) {
  const t = data?.totals;
  const kpis: [string, number][] = [
    ["Lượt xem trang", t?.pageViews ?? 0],
    ["Lượt tìm kiếm 5-trong-1", t?.searches ?? 0],
    ["Lập lịch Bộ 3 (60s)", t?.plannerUses ?? 0],
    ["Soi hàng thật 5 bước", t?.authenticityChecks ?? 0],
    ["Bấm Tư vấn / Zalo", (t?.consultClicks ?? 0) + (t?.zaloOpens ?? 0)],
    ["Lượt bấm phát video", t?.videoPlays ?? 0],
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-leaf">Tín hiệu 90 ngày gần nhất</p>
          <h2 className="mt-0.5 text-xl font-extrabold text-deep">Nhu cầu độc giả &amp; Chuyển đổi</h2>
          <p className="mt-1 text-xs text-soft">
            {data?.updatedAt
              ? `Cập nhật gần nhất: ${new Date(data.updatedAt).toLocaleString("vi-VN")}`
              : "Chưa có dữ liệu thống kê."}
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={onRefresh}
          className="rounded-full bg-deep px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {loading ? "Đang tải…" : "Làm mới số liệu"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {kpis.map(([label, val]) => (
          <div key={label} className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
            <span className="block text-xs font-semibold text-soft">{label}</span>
            <b className="mt-1 block text-2xl font-extrabold text-deep tabular-nums">
              {val.toLocaleString("vi-VN")}
            </b>
          </div>
        ))}
      </div>

      {/* Khoảng trống nội dung: từ khoá độc giả tìm nhưng chưa có bài */}
      <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#b45a0c]">Cơ hội viết bài mới</p>
            <h3 className="text-lg font-extrabold text-deep">
              Từ khoá độc giả tìm nhưng 0 kết quả ({data?.zeroResultSearches.length ?? 0})
            </h3>
          </div>
        </div>
        <p className="mt-1 text-sm text-soft">
          Đây là những câu hỏi bà con gõ trực tiếp vào ô tìm kiếm nhưng trang chưa có nội dung khớp. Bấm "+ Soạn bài" để tạo bản nháp ngay.
        </p>

        {!data || data.zeroResultSearches.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-paper p-4 text-sm text-soft">
            Chưa ghi nhận từ khoá 0 kết quả nào. Khi độc giả tìm kiếm trên trang, các chủ đề còn thiếu sẽ hiện tại đây.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-black/10 rounded-2xl border border-black/10 bg-paper">
            {data.zeroResultSearches.map((item) => (
              <li key={item.query} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <b className="text-sm text-deep">"{item.query}"</b>
                  <span className="ml-2 text-xs text-soft tabular-nums">{item.count} lượt tìm</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDraftFromTopic(item.query)}
                  className="shrink-0 whitespace-nowrap rounded-full bg-sun px-3.5 py-1.5 text-xs font-extrabold text-deep"
                >
                  + Soạn bài ngay
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
          <h3 className="text-base font-extrabold text-deep">Top trang được đọc nhiều</h3>
          {!data || data.topPaths.length === 0 ? (
            <p className="mt-3 text-sm text-soft">Chưa có dữ liệu lượt xem.</p>
          ) : (
            <ol className="mt-3 space-y-2 text-sm">
              {data.topPaths.map((p, i) => (
                <li key={p.path} className="flex items-center justify-between gap-3 border-b border-black/5 pb-2 last:border-0">
                  <a
                    href={p.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 truncate font-semibold text-deep hover:text-leaf"
                  >
                    <span className="mr-2 font-mono text-xs text-soft">{String(i + 1).padStart(2, "0")}</span>
                    {p.path}
                  </a>
                  <span className="shrink-0 font-bold text-leaf tabular-nums">{p.count}</span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
          <h3 className="text-base font-extrabold text-deep">Top từ khoá tìm kiếm phổ biến</h3>
          {!data || data.topSearches.length === 0 ? (
            <p className="mt-3 text-sm text-soft">Chưa có dữ liệu tìm kiếm.</p>
          ) : (
            <ol className="mt-3 space-y-2 text-sm">
              {data.topSearches.map((s, i) => (
                <li key={s.query} className="flex items-center justify-between gap-3 border-b border-black/5 pb-2 last:border-0">
                  <span className="min-w-0 truncate font-semibold text-deep">
                    <span className="mr-2 font-mono text-xs text-soft">{String(i + 1).padStart(2, "0")}</span>
                    {s.query}
                  </span>
                  <span className="shrink-0 font-bold text-leaf tabular-nums">{s.count}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
