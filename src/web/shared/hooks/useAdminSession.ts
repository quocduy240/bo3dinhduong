import { useEffect, useState } from "react";

const TOKEN_KEY = "bo3-admin-token"; // dự phòng: chỉ lưu sessionStorage, tự xoá khi đóng trình duyệt

/**
 * Phiên quản trị. Ưu tiên đăng nhập Gmail qua Cloudflare Access (cookie do Cloudflare quản lý, không lưu gì ở trình duyệt);
 * nếu chưa bật Access thì dùng ADMIN_TOKEN nhập tay như cũ.
 */
export function useAdminSession() {
  const [email, setEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [token, setTokenState] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/me", { credentials: "same-origin", cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as { email: string }).email : null))
      .catch(() => null)
      .then((e) => { if (alive) { setEmail(e); setChecking(false); } });
    return () => { alive = false; };
  }, []);

  const setToken = (t: string) => {
    if (t) sessionStorage.setItem(TOKEN_KEY, t); else sessionStorage.removeItem(TOKEN_KEY);
    setTokenState(t);
  };
  /** Header gửi kèm API: rỗng khi đã đăng nhập Gmail (Cloudflare tự gắn JWT). */
  const authHeaders: Record<string, string> = !email && token ? { Authorization: `Bearer ${token}` } : {};
  return { email, checking, token, setToken, authHeaders, signedIn: !!email || !!token };
}

export const ACCESS_LOGOUT_URL = "/cdn-cgi/access/logout";
