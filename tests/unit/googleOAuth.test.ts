import { describe, expect, it } from "vitest";
import { createApp } from "../../src/worker/app";
import type { Env } from "../../src/worker/core/env";
import { parseEmails } from "../../src/worker/core/http/access";
import {
  ADMIN_SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  consumeGoogleOAuthState,
  createAdminSession,
  createGoogleAuthRequest,
  deleteAdminSession,
  exchangeGoogleCodeForIdentity,
  isAllowedMutationOrigin,
  readAdminSession,
  resolveAuthOrigin,
} from "../../src/worker/core/http/googleOAuth";

function createMemoryKv(): KVNamespace {
  const store = new Map<string, string>();
  return {
    get: async (key: string) => store.get(key) ?? null,
    put: async (key: string, value: string) => {
      store.set(key, value);
    },
    delete: async (key: string) => {
      store.delete(key);
    },
    list: async () => ({ keys: [], list_complete: true, cacheStatus: null }),
    getWithMetadata: async () => ({ value: null, metadata: null, cacheStatus: null }),
  } as unknown as KVNamespace;
}

function makeEnv(kv: KVNamespace, overrides: Partial<Env> = {}): Env {
  return {
    DB: {} as D1Database,
    CACHE: kv,
    MEDIA: {} as R2Bucket,
    ASSETS: { fetch: async () => new Response("Not Found", { status: 404 }) } as unknown as Fetcher,
    APP_ENV: "production",
    SITE_URL: "https://bo3dinhduong.duyvo.win",
    STORE_URL: "https://thucduongphuctho.net",
    EMBED_ALLOWED_ORIGINS: "https://thucduongphuctho.net",
    ADMIN_TOKEN: "test-admin-token-at-least-32-chars-long-0000",
    ADMIN_EMAILS: "quocduy240@gmail.com,duyweb5@gmail.com",
    GOOGLE_CLIENT_ID: "test-google-client-id.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "test-google-client-secret",
    YT_CHANNEL_ID: "UCtest",
    YT_AUTO_PUBLISH: "true",
    YT_KEYWORDS_TAO: "tảo",
    YT_KEYWORDS_CO: "cỏ",
    YT_KEYWORDS_GREENS: "greens",
    YT_BLOCK_NEAR_PRODUCT: "bệnh",
    GEMINI_MODEL: "gemini-flash-latest",
    WORKERS_AI_MODEL: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    ...overrides,
  };
}

describe("Google OAuth 2.0 trực tiếp cho /admin", () => {
  const allowedEmails = parseEmails("quocduy240@gmail.com, duyweb5@gmail.com");
  const config = {
    clientId: "cid.apps.googleusercontent.com",
    clientSecret: "csecret",
  };

  it("tạo URL xác thực Google kèm PKCE S256 và state dùng một lần gắn với cookie nonce", async () => {
    const kv = createMemoryKv();
    const { url, nonce, state } = await createGoogleAuthRequest(
      kv,
      config,
      "https://bo3dinhduong.duyvo.win/auth/callback",
    );
    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://accounts.google.com");
    expect(parsed.pathname).toBe("/o/oauth2/v2/auth");
    expect(parsed.searchParams.get("client_id")).toBe(config.clientId);
    expect(parsed.searchParams.get("redirect_uri")).toBe("https://bo3dinhduong.duyvo.win/auth/callback");
    expect(parsed.searchParams.get("code_challenge_method")).toBe("S256");
    expect(parsed.searchParams.get("code_challenge")).toBeTruthy();
    expect(parsed.searchParams.get("prompt")).toBe("select_account");

    // Sai cookie nonce bị từ chối và state đã bị huỷ (single-use)
    const wrong = await consumeGoogleOAuthState(kv, state, "wrong-nonce");
    expect(wrong).toBeNull();
    const replay = await consumeGoogleOAuthState(kv, state, nonce);
    expect(replay).toBeNull();

    // Đúng cookie nonce được chấp nhận đúng 1 lần
    const second = await createGoogleAuthRequest(
      kv,
      config,
      "https://bo3dinhduong.duyvo.win/auth/callback",
    );
    const ok = await consumeGoogleOAuthState(kv, second.state, second.nonce);
    expect(ok?.redirectUri).toBe("https://bo3dinhduong.duyvo.win/auth/callback");
    expect(await consumeGoogleOAuthState(kv, second.state, second.nonce)).toBeNull();
  });

  it("chấp nhận cả quocduy240@gmail.com và duyweb5@gmail.com, từ chối Gmail ngoài danh sách hoặc chưa xác minh", async () => {
    const mockGoogle = (email: string, emailVerified: boolean): typeof fetch =>
      (async (input: RequestInfo | URL) => {
        const u = String(input);
        if (u.includes("oauth2.googleapis.com/token")) {
          return new Response(JSON.stringify({ access_token: "ya29.mock" }), { status: 200 });
        }
        if (u.includes("openidconnect.googleapis.com/v1/userinfo")) {
          return new Response(
            JSON.stringify({ email, email_verified: emailVerified, name: "Quản trị" }),
            { status: 200 },
          );
        }
        return new Response("not found", { status: 404 });
      }) as typeof fetch;

    const r1 = await exchangeGoogleCodeForIdentity({
      code: "code1",
      codeVerifier: "ver1",
      redirectUri: "https://bo3dinhduong.duyvo.win/auth/callback",
      config,
      allowedEmails,
      fetcher: mockGoogle("QuocDuy240@gmail.com", true),
    });
    expect(r1).toEqual({ ok: true, identity: { email: "quocduy240@gmail.com", name: "Quản trị" } });

    const r2 = await exchangeGoogleCodeForIdentity({
      code: "code2",
      codeVerifier: "ver2",
      redirectUri: "https://bo3dinhduong.duyvo.win/auth/callback",
      config,
      allowedEmails,
      fetcher: mockGoogle("DuyWeb5@gmail.com", true),
    });
    expect(r2).toEqual({ ok: true, identity: { email: "duyweb5@gmail.com", name: "Quản trị" } });

    const rForbidden = await exchangeGoogleCodeForIdentity({
      code: "code3",
      codeVerifier: "ver3",
      redirectUri: "https://bo3dinhduong.duyvo.win/auth/callback",
      config,
      allowedEmails,
      fetcher: mockGoogle("nguoi-la@gmail.com", true),
    });
    expect(rForbidden.ok).toBe(false);
    if (!rForbidden.ok) expect(rForbidden.code).toBe("FORBIDDEN_EMAIL");

    const rUnverified = await exchangeGoogleCodeForIdentity({
      code: "code4",
      codeVerifier: "ver4",
      redirectUri: "https://bo3dinhduong.duyvo.win/auth/callback",
      config,
      allowedEmails,
      fetcher: mockGoogle("duyweb5@gmail.com", false),
    });
    expect(rUnverified.ok).toBe(false);
    if (!rUnverified.ok) expect(rUnverified.code).toBe("UNVERIFIED_EMAIL");
  });

  it("quản lý phiên KV, tự thu hồi khi gỡ email khỏi ADMIN_EMAILS và khi đăng xuất", async () => {
    const kv = createMemoryKv();
    const sid = await createAdminSession(kv, { email: "duyweb5@gmail.com", name: "Duy" });
    expect((await readAdminSession(kv, sid, "quocduy240@gmail.com,duyweb5@gmail.com"))?.email).toBe(
      "duyweb5@gmail.com",
    );
    // Nếu email bị gỡ khỏi ADMIN_EMAILS thì phiên bị vô hiệu ngay
    expect(await readAdminSession(kv, sid, "quocduy240@gmail.com")).toBeNull();

    const sid2 = await createAdminSession(kv, { email: "quocduy240@gmail.com" });
    await deleteAdminSession(kv, sid2);
    expect(await readAdminSession(kv, sid2, "quocduy240@gmail.com,duyweb5@gmail.com")).toBeNull();
  });

  it("kiểm tra origin đúng cho production, APP_URL preview và chặn origin giả mạo", () => {
    const prodEnv = { SITE_URL: "https://bo3dinhduong.duyvo.win" };
    expect(resolveAuthOrigin(prodEnv, "https://bo3dinhduong.duyvo.win/api/auth/google/url")).toBe(
      "https://bo3dinhduong.duyvo.win",
    );
    expect(
      resolveAuthOrigin(
        { APP_URL: "https://preview.run.app/", SITE_URL: "https://bo3dinhduong.duyvo.win" },
        "http://localhost:3000/api/auth/google/url",
      ),
    ).toBe("https://preview.run.app");

    expect(
      isAllowedMutationOrigin(
        "https://bo3dinhduong.duyvo.win",
        prodEnv,
        "https://bo3dinhduong.duyvo.win/api/auth/logout",
      ),
    ).toBe(true);
    expect(
      isAllowedMutationOrigin(
        "https://evil.example.com",
        prodEnv,
        "https://bo3dinhduong.duyvo.win/api/auth/logout",
      ),
    ).toBe(false);
    expect(
      isAllowedMutationOrigin(undefined, prodEnv, "https://bo3dinhduong.duyvo.win/api/auth/logout"),
    ).toBe(false);
  });

  it("route HTTP: /api/auth/google/url, /auth/callback(/), /api/admin/me và CSRF /api/auth/logout", async () => {
    const kv = createMemoryKv();
    const env = makeEnv(kv);
    const app = createApp();

    // 1. Lấy URL xác thực Google
    const urlRes = await app.fetch(
      new Request("https://bo3dinhduong.duyvo.win/api/auth/google/url"),
      env,
    );
    expect(urlRes.status).toBe(200);
    const setCookie = urlRes.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain(`${OAUTH_STATE_COOKIE}=`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=None");
    expect(setCookie).toContain("Path=/auth/callback");

    // 2. Callback sai state trả 400 + CSP nonce + xoá cookie state (cả /auth/callback và /auth/callback/)
    for (const cbPath of ["/auth/callback", "/auth/callback/"]) {
      const cbRes = await app.fetch(
        new Request(`https://bo3dinhduong.duyvo.win${cbPath}?code=abc&state=deadbeef`),
        env,
      );
      expect(cbRes.status).toBe(400);
      expect(cbRes.headers.get("Content-Security-Policy")).toContain("script-src 'nonce-");
      expect(cbRes.headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin-allow-popups");
      expect(cbRes.headers.get("Set-Cookie") ?? "").toContain("Max-Age=0");
    }

    // 3. Phiên hợp lệ vào được /api/admin/me; logout yêu cầu Origin cùng trang
    const sid = await createAdminSession(kv, { email: "quocduy240@gmail.com", name: "Duy" });
    const meRes = await app.fetch(
      new Request("https://bo3dinhduong.duyvo.win/api/admin/me", {
        headers: { Cookie: `${ADMIN_SESSION_COOKIE}=${sid}` },
      }),
      env,
    );
    expect(meRes.status).toBe(200);
    expect(await meRes.json()).toMatchObject({
      email: "quocduy240@gmail.com",
      via: "google",
      googleOAuthConfigured: true,
    });

    // Logout cross-origin bị chặn 403
    const badLogout = await app.fetch(
      new Request("https://bo3dinhduong.duyvo.win/api/auth/logout", {
        method: "POST",
        headers: {
          Cookie: `${ADMIN_SESSION_COOKIE}=${sid}`,
          Origin: "https://evil.example.com",
        },
      }),
      env,
    );
    expect(badLogout.status).toBe(403);

    // Logout same-origin thành công và huỷ phiên KV
    const okLogout = await app.fetch(
      new Request("https://bo3dinhduong.duyvo.win/api/auth/logout", {
        method: "POST",
        headers: {
          Cookie: `${ADMIN_SESSION_COOKIE}=${sid}`,
          Origin: "https://bo3dinhduong.duyvo.win",
        },
      }),
      env,
    );
    expect(okLogout.status).toBe(200);

    const meAfterLogout = await app.fetch(
      new Request("https://bo3dinhduong.duyvo.win/api/admin/me", {
        headers: { Cookie: `${ADMIN_SESSION_COOKIE}=${sid}` },
      }),
      env,
    );
    expect(meAfterLogout.status).toBe(401);
  });
});
