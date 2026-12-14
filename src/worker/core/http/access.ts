/**
 * Xác thực đăng nhập Gmail qua Cloudflare Access (Zero Trust).
 * Cloudflare Access chặn /admin và /api/admin trước khi tới Worker, người dùng đăng nhập Google,
 * rồi Cloudflare gắn JWT ký RS256 vào header "Cf-Access-Jwt-Assertion". Worker kiểm tra lại:
 * chữ ký (khoá công khai của đội), aud (Application Audience), hạn dùng và email trong ADMIN_EMAILS.
 */
type Jwk = JsonWebKey & { kid: string };
const keyCache = new Map<string, { at: number; keys: Jwk[] }>();

const b64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (ch) => ch.charCodeAt(0));
const decodeJson = <T>(s: string): T => JSON.parse(new TextDecoder().decode(b64url(s))) as T;

export interface AccessClaims { email?: string; aud?: string | string[]; exp?: number; nbf?: number; iss?: string }

const TEAM_DOMAIN_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

export function normalizeTeamDomain(raw: string | undefined): string | null {
  const clean = (raw ?? "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "").toLowerCase();
  return clean && TEAM_DOMAIN_RE.test(clean) ? clean : null;
}

async function getKeys(teamDomain: string, fetcher: typeof fetch): Promise<Jwk[]> {
  const hit = keyCache.get(teamDomain);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.keys;
  const res = await fetcher(`https://${teamDomain}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`certs ${res.status}`);
  const { keys } = (await res.json()) as { keys: Jwk[] };
  keyCache.set(teamDomain, { at: Date.now(), keys });
  return keys;
}

/** Trả email đã xác thực, hoặc null nếu JWT không hợp lệ hay email không được phép. */
export async function verifyAccessJwt(
  jwt: string,
  opts: { teamDomain: string; aud: string; allowedEmails: string[]; now?: number; fetcher?: typeof fetch },
): Promise<string | null> {
  const teamDomain = normalizeTeamDomain(opts.teamDomain);
  if (!teamDomain) return null;
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  const [h, p, s] = parts as [string, string, string];
  let header: { alg?: string; kid?: string }, claims: AccessClaims;
  try { header = decodeJson(h); claims = decodeJson(p); } catch { return null; }
  if (header.alg !== "RS256" || !header.kid) return null;
  const now = Math.floor((opts.now ?? Date.now()) / 1000);
  const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!auds.includes(opts.aud)) return null;
  if (!claims.exp || claims.exp < now || (claims.nbf && claims.nbf > now + 60)) return null;
  if (claims.iss !== `https://${teamDomain}`) return null;
  const email = (claims.email ?? "").trim().toLowerCase();
  if (!email || !opts.allowedEmails.includes(email)) return null;
  const jwk = (await getKeys(teamDomain, opts.fetcher ?? fetch)).find((k) => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(s), new TextEncoder().encode(`${h}.${p}`));
  return ok ? email : null;
}

export const parseEmails = (csv: string | undefined) => (csv ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
