import { useEffect, useRef, useState } from "react";

interface GoogleSignInButtonProps {
  configured: boolean;
  initialError?: string;
  onSuccess: () => Promise<boolean> | void;
}

/**
 * Nút đăng nhập Google OAuth 2.0 (Sign in with Google) cho khu quản trị:
 * - Gọi /api/auth/google/url để lấy URL xác thực Google + PKCE + cookie nonce gắn trình duyệt.
 * - Mở trực tiếp cửa sổ accounts.google.com; lắng nghe postMessage đúng origin và theo dõi đóng popup.
 */
export function GoogleSignInButton({ configured, initialError, onSuccess }: GoogleSignInButtonProps) {
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialError) setError(initialError);
  }, [initialError]);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      const data = event.data as { type?: string; error?: string } | null;
      if (data?.type === "OAUTH_AUTH_SUCCESS") {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError("");
        void onSuccess();
      } else if (data?.type === "OAUTH_AUTH_ERROR") {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setError(data.error || "Đăng nhập Google không thành công.");
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      stopPolling();
    };
  }, [onSuccess]);

  const handleGoogleLogin = async () => {
    setError("");
    setConnecting(true);
    try {
      const res = await fetch("/api/auth/google/url", {
        credentials: "include",
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.url) {
        throw new Error(json.error?.message || "Không thể khởi tạo đăng nhập Google.");
      }

      const popup = window.open(
        json.url,
        "bo3_google_oauth",
        "width=520,height=640,noopener=no",
      );

      if (!popup) {
        // Nếu đang mở trực tiếp (không nằm trong iframe), chuyển hướng thẳng trên điện thoại
        let inIframe = false;
        try {
          inIframe = window.self !== window.top;
        } catch {
          inIframe = true;
        }
        if (!inIframe) {
          window.location.assign(json.url);
          return;
        }
        setConnecting(false);
        setError("Trình duyệt đang chặn cửa sổ bật lên (popup). Hãy cho phép popup rồi bấm lại.");
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        // Kiểm tra lại phiên trong trường hợp chính sách trình duyệt tách window.opener
        await onSuccess();
      }, 500);
    } catch (err) {
      setConnecting(false);
      setError(err instanceof Error ? err.message : "Đăng nhập Google thất bại.");
    }
  };

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => void handleGoogleLogin()}
        disabled={connecting || !configured}
        className="flex w-full items-center justify-center gap-2.5 rounded-full border border-black/15 bg-white px-4 py-3 font-bold text-ink shadow-xs transition hover:bg-paper active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.08.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.25 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.25a12 12 0 0 0 0 10.74l4-3.1Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.76c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1c.95-2.85 3.61-4.97 6.75-4.97Z"
          />
        </svg>
        <span>{connecting ? "Đang mở xác thực Google…" : "Đăng nhập bằng Google (Gmail)"}</span>
      </button>

      {configured ? (
        <p className="mt-2 text-xs text-soft">
          Xác thực trực tiếp qua tài khoản Google. Chỉ Gmail quản trị được cấp quyền mới vào được.
        </p>
      ) : (
        <p className="mt-2 rounded-xl bg-[#fff6ec] p-2.5 text-xs text-[#9a4d09]">
          Chưa cấu hình <b>GOOGLE_CLIENT_ID</b> và <b>GOOGLE_CLIENT_SECRET</b> trên máy chủ. Hãy thêm 2 biến bí mật này để bật đăng nhập Google.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2.5 rounded-xl bg-[#fff1ec] p-3 text-sm text-[#a23b1c]">
          {error}
        </p>
      )}
    </div>
  );
}
