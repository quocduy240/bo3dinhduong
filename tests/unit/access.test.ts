import { describe, expect, it } from "vitest";
import { verifyAccessJwt } from "../../src/worker/core/http/access";

const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = (o: object) => b64u(new TextEncoder().encode(JSON.stringify(o)));

async function setup() {
  const kp = (await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  const pub = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "k1" };
  const sign = async (claims: object) => {
    const h = enc({ alg: "RS256", kid: "k1" }), p = enc(claims);
    const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, new TextEncoder().encode(`${h}.${p}`));
    return `${h}.${p}.${b64u(sig)}`;
  };
  const fetcher = (async () => new Response(JSON.stringify({ keys: [pub] }))) as unknown as typeof fetch;
  return { sign, fetcher };
}

describe("đăng nhập Gmail qua Cloudflare Access", () => {
  const now = Date.now(), exp = Math.floor(now / 1000) + 600;
  const base = { teamDomain: "doi-test.cloudflareaccess.com", aud: "aud123", allowedEmails: ["quocduy240@gmail.com"], now };

  it("chấp nhận JWT hợp lệ của Gmail được phép", async () => {
    const { sign, fetcher } = await setup();
    const jwt = await sign({ email: "QuocDuy240@gmail.com", aud: ["aud123"], exp, iss: "https://doi-test.cloudflareaccess.com" });
    expect(await verifyAccessJwt(jwt, { ...base, fetcher })).toBe("quocduy240@gmail.com");
  });
  it("từ chối Gmail khác, sai aud, hết hạn hoặc chữ ký giả", async () => {
    const { sign, fetcher } = await setup();
    const other = await setup();
    expect(await verifyAccessJwt(await sign({ email: "nguoi-khac@gmail.com", aud: "aud123", exp }), { ...base, fetcher })).toBeNull();
    expect(await verifyAccessJwt(await sign({ email: "quocduy240@gmail.com", aud: "khac", exp }), { ...base, fetcher })).toBeNull();
    expect(await verifyAccessJwt(await sign({ email: "quocduy240@gmail.com", aud: "aud123", exp: exp - 1200 }), { ...base, fetcher })).toBeNull();
    expect(await verifyAccessJwt(await other.sign({ email: "quocduy240@gmail.com", aud: "aud123", exp }), { ...base, fetcher: (async () => new Response(JSON.stringify({ keys: [] }))) as unknown as typeof fetch })).toBeNull();
    expect(await verifyAccessJwt(await other.sign({ email: "quocduy240@gmail.com", aud: "aud123", exp }), { ...base, fetcher })).toBeNull();
    expect(await verifyAccessJwt("abc.def", { ...base, fetcher })).toBeNull();
  });
});
