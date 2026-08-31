const API_URL = process.env.PRMS_API_URL;
const CLIENT_ID = process.env.PRMS_CLIENT_ID;
const CLIENT_SECRET = process.env.PRMS_CLIENT_SECRET;
const EXTERNAL_BEARER = process.env.PRMS_BEARER_TOKEN;
const MAX_TTL = 4 * 60 * 1000;
let cached: { value: string; expiresAt: number } | null = null;

function base() {
  if (!API_URL) throw new Error("PRMS_API_URL is not configured.");
  let u: URL;
  try { u = new URL(API_URL); } catch { throw new Error("PRMS_API_URL is invalid."); }
  if (process.env.NODE_ENV === "production" && u.protocol !== "https:") {
    throw new Error("PRMS_API_URL must use HTTPS in production.");
  }
  return u.toString().replace(/\/$/, "");
}

export async function getPrmsAccessToken(forceRefresh = false) {
  if (!CLIENT_ID || !CLIENT_SECRET) throw new Error("PRMS_CLIENT_ID/PRMS_CLIENT_SECRET are not configured.");
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) return cached.value;

  const headers = new Headers({ "Content-Type": "application/json", Accept: "application/json" });
  if (EXTERNAL_BEARER) headers.set("Authorization", `Bearer ${EXTERNAL_BEARER}`);

  const response = await fetch(`${base()}/api/account/token`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ClientId: CLIENT_ID, ClientSecret: CLIENT_SECRET }),
    cache: "no-store",
    redirect: "error"
  });
  const raw = await response.text();

  if (!response.ok) {
    throw new Error(
      `PRMS authentication failed (${response.status}). ${raw.slice(0, 500)}`
    );
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    const contentType = response.headers.get("content-type") ?? "";
    throw new Error(
      `PRMS authentication returned non-JSON response. ` +
      `HTTP ${response.status}; Content-Type=${contentType}; Body=${raw.slice(0, 500)}`
    );
  }
  const token = data["accessToken"];
  if (typeof token !== "string" || token.length < 16 || token.length > 8192) {
    throw new Error("PRMS authentication returned an invalid accessToken.");
  }
  const exp = typeof data.expires_in === "number" && Number.isFinite(data.expires_in) ? data.expires_in * 1000 : MAX_TTL;
  const ttl = Math.max(30_000, Math.min(MAX_TTL, exp - 30_000));
  cached = { value: token, expiresAt: Date.now() + ttl };
  return token;
}

export function prmsBaseUrl() { return base(); }
