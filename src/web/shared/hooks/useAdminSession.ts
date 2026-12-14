import { useCallback, useEffect, useState } from "react";

const TOKEN_KEY = "bo3-admin-token"; // dự phòng: chỉ lưu sessionStorage, tự xoá khi đóng trình duyệt

export type AdminAuthVia = "google" | "cloudflare-access" | null;

interface MePayload {
  email?: string;
  name?: string;
  via?: "google" | "cloudflare-access";
  googleOAuthConfigured?: boolean;
}

/**
 * Phiên quản trị:
 * 1) Ưu tiên xác thực trực tiếp qua Google OAuth 2.0 (cookie HttpOnly lưu trong KV, chỉ 2 Gmail quản trị).
 * 2) Dự phòng: Cloudflare Access hoặc ADMIN_TOKEN nhập tay.
 */
export function useAdminSession() {
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [via, setVia] = useState<AdminAuthVia>(null);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(true);
  const [checking, setChecking] = useState(true);
  const [oauthError, setOauthError] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    const err = params.get("auth_error")?.trim() ?? "";
    if (err) {
      params.delete("auth_error");
      const next = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${next ? `?${next}` : ""}`);
    }
    return err;
  });
  const [token, setTokenState] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");

  const refreshSession = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/admin/me", { credentials: "include", cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as MePayload;
      if (typeof data.googleOAuthConfigured === "boolean") {
        setGoogleOAuthConfigured(data.googleOAuthConfigured);
      }
      if (res.ok && data.email) {
        setEmail(data.email);
        setName(data.name ?? null);
        setVia(data.via ?? "google");
        setOauthError("");
        return true;
      }
      setEmail(null);
      setName(null);
      setVia(null);
      return false;
    } catch {
      setEmail(null);
      setName(null);
      setVia(null);
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const setToken = (t: string) => {
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
    else sessionStorage.removeItem(TOKEN_KEY);
    setTokenState(t);
  };

  const signOut = useCallback(async () => {
    setToken("");
    if (via === "google") {
      try {
        await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      } catch {
        // Bỏ qua lỗi mạng tạm thời, vẫn xoá trạng thái giao diện
      }
      setEmail(null);
      setName(null);
      setVia(null);
      return;
    }
    if (via === "cloudflare-access") {
      window.location.href = ACCESS_LOGOUT_URL;
      return;
    }
    setEmail(null);
    setName(null);
    setVia(null);
  }, [via]);

  /** Header gửi kèm API: rỗng khi đã đăng nhập Gmail (trình duyệt tự gửi cookie HttpOnly). */
  const authHeaders: Record<string, string> = !email && token ? { Authorization: `Bearer ${token}` } : {};

  return {
    email,
    name,
    via,
    googleOAuthConfigured,
    oauthError,
    setOauthError,
    checking,
    token,
    setToken,
    authHeaders,
    signedIn: !!email || !!token,
    refreshSession,
    signOut,
  };
}

export const ACCESS_LOGOUT_URL = "/cdn-cgi/access/logout";
