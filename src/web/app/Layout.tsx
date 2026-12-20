import { NavLink, Outlet, Link, useLocation } from "react-router";
import { useEffect, useState } from "react";
import { ConsultButton } from "../shared/ui/ConsultButton";
import { ConsultPhones } from "../shared/ui/ConsultPhones";
import { consultUrl } from "../shared/ui/config";
import { SearchDialog } from "../features/search/SearchDialog";
import { RELATIONSHIP_NOTE, SITE_NAME } from "@shared/brand";
import { useScrollDirection } from "../shared/hooks/useScrollDirection";
import { preloadRoute } from "./router";

const tabs = [
  ["/", "Trang chủ", "M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"],
  ["/kien-thuc", "Kiến thức", "M4 5h7v14H4zM13 5h7v14h-7z"],
  ["/video", "Video", "M4 6h12v12H4zM16 10l5-3v10l-5-3z"],
  ["/thu-vien-tai-lieu", "Tài liệu", "M6 3h9l4 4v14H6zM14 3v5h5"],
] as const;

export function Layout() {
  const { pathname } = useLocation();
  const [search, setSearch] = useState(false);
  const down = useScrollDirection() === "down";
  useEffect(() => { scrollTo({ top: 0 }); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="min-h-dvh pb-[calc(8rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="flex min-w-0 items-center gap-2 font-extrabold text-deep"><img src="/icon.svg" alt="" width="28" height="28" /><span className="truncate">{SITE_NAME}</span></Link>
          <nav className="ml-6 hidden gap-5 text-sm font-semibold md:flex">
            {tabs.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end
                onMouseEnter={() => preloadRoute(to)}
                onFocus={() => preloadRoute(to)}
                className={({ isActive }) => (`whitespace-nowrap shrink-0 ${isActive ? "text-leaf" : "text-soft hover:text-ink"}`)}
              >
                {label}
              </NavLink>
            ))}
            <NavLink
              to="/so-do"
              end
              onMouseEnter={() => preloadRoute("/so-do")}
              onFocus={() => preloadRoute("/so-do")}
              className={({ isActive }) => (`whitespace-nowrap shrink-0 ${isActive ? "text-leaf" : "text-soft hover:text-ink"}`)}
            >
              Sơ đồ
            </NavLink>
          </nav>
          <button onClick={() => setSearch(true)} className="ml-auto rounded-full p-2 text-soft hover:bg-black/5" aria-label="Tìm kiếm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
          </button>
          <Link to="/tai-tro" onMouseEnter={() => preloadRoute("/tai-tro")} onFocus={() => preloadRoute("/tai-tro")} className="rounded-full p-2 text-[#c2410c] hover:bg-black/5 md:flex md:items-center md:gap-1 md:px-3 md:text-sm md:font-bold" aria-label="Tài trợ Duy Vo">
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2 0 3.5 1.1 4.3 2.6.8-1.5 2.3-2.6 4.3-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" /></svg>
            <span className="hidden md:inline">Tài trợ</span>
          </Link>
          <span className="hidden md:block"><ConsultButton medium="header" label="Tư vấn" className="!py-2" /></span>
        </div>
      </header>

      <Outlet />

      <footer className="mx-auto mt-16 max-w-6xl px-4 py-10 text-sm text-soft">
        <p><b className="text-ink">Vì sao Duy Vo chia sẻ:</b> {RELATIONSHIP_NOTE} Các bài viết do Duy Vo tổng hợp và nghiên cứu chuyên sâu từ các chuyên gia và tài liệu đáng tin cậy, có ghi nguồn để quý bà con tự kiểm tra. Bà con hãy tìm hiểu chi tiết và hỏi ý kiến bác sĩ khi cần trước khi quyết định mua dùng.</p>
        <p className="mt-3"><b className="text-ink">Miễn trừ trách nhiệm:</b> nội dung là chia sẻ kinh nghiệm cá nhân và tổng hợp từ tài liệu công khai, không phải lời khuyên y khoa, không cam kết hiệu quả. Sản phẩm là thực phẩm bổ sung, không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.</p>
        <div className="mt-5 rounded-2xl bg-panel p-4">
          <p><b className="text-ink">Tư vấn tại Thực Dưỡng Phúc Thọ</b> (cửa hàng thực dưỡng đã đăng ký với Bộ Công Thương): <a className="font-semibold text-leaf underline" href={consultUrl("footer")} target="_blank" rel="noopener">thucduongphuctho.net</a></p>
          <div className="mt-2"><ConsultPhones medium="footer" tone="light" /></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="sig text-lg">Duy Vo</span>
          <Link to="/lap-lich" onMouseEnter={() => preloadRoute("/lap-lich")} onFocus={() => preloadRoute("/lap-lich")} className="font-semibold text-leaf underline">Lập lịch Bộ 3 (60s)</Link>
          <Link to="/so-do" onMouseEnter={() => preloadRoute("/so-do")} onFocus={() => preloadRoute("/so-do")} className="font-semibold text-leaf underline">Kho sơ đồ &amp; Infographic</Link>
          <Link to="/giao-luu" onMouseEnter={() => preloadRoute("/giao-luu")} onFocus={() => preloadRoute("/giao-luu")} className="font-semibold text-leaf underline">Giao lưu với Duy Vo</Link>
          <Link to="/tai-tro" onMouseEnter={() => preloadRoute("/tai-tro")} onFocus={() => preloadRoute("/tai-tro")} className="font-semibold text-[#c2410c] underline">Tài trợ Duy Vo</Link>
        </div>
        <p className="mt-3">Trang thông tin độc lập, không phải trang chính thức của Micro Ingredients, Purely Inspired hay NOW Foods. <Link to="/cach-bien-soan" onMouseEnter={() => preloadRoute("/cach-bien-soan")} onFocus={() => preloadRoute("/cach-bien-soan")} className="font-semibold text-leaf underline">Cách Duy Vo biên soạn</Link></p>
      </footer>

      {/* Điện thoại: nút tư vấn trong tầm ngón cái + thanh điều hướng dưới */}
      <div className="fixed inset-x-0 bottom-0 z-40 md:hidden">
        <div className={`pointer-events-none flex justify-end px-3 pb-2 transition-transform duration-200 ${down ? "translate-y-[calc(100%+4rem)]" : ""}`}><ConsultButton medium="sticky-mobile" className="pointer-events-auto whitespace-nowrap !px-4 !py-2.5 text-[15px] shadow-lg" /></div>
        <nav className="grid grid-cols-4 border-t border-black/10 bg-white pb-[env(safe-area-inset-bottom)]">
          {tabs.map(([to, label, d]) => (
            <NavLink
              key={to}
              to={to}
              end
              onTouchStart={() => preloadRoute(to)}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? "text-leaf" : "text-soft"}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={d} /></svg>{label}
            </NavLink>
          ))}
        </nav>
      </div>
      {search && <SearchDialog onClose={() => setSearch(false)} />}
    </div>
  );
}
