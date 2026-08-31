import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = process.env.NODE_ENV === "production" ? "__Host-prms_session" : "prms_session";
const CSRF_COOKIE = "prms_csrf";
const TTL = 8 * 60 * 60;
const MAX_BODY_BYTES = 16 * 1024;

function getSecret(name: string) {
  const v = process.env[name];
  if (!v || v.length < 32) throw new Error(`${name} must be at least 32 characters.`);
  return v;
}
function equal(a: string, b: string) { const x=Buffer.from(a), y=Buffer.from(b); return x.length===y.length && crypto.timingSafeEqual(x,y); }
function sign(value: string) { return crypto.createHmac("sha256", getSecret("PRMS_SESSION_SECRET")).update(value).digest("base64url"); }
export function createSessionValue() { const exp=Math.floor(Date.now()/1000)+TTL; const nonce=crypto.randomBytes(24).toString("base64url"); const payload=`${exp}.${nonce}`; return `${payload}.${sign(payload)}`; }
export function verifySessionValue(v?: string|null) { if(!v)return false; const p=v.split("."); if(p.length!==3)return false; const [exp,nonce,sig]=p; const n=Number(exp); return Number.isSafeInteger(n)&&n>Math.floor(Date.now()/1000)&&/^[A-Za-z0-9_-]{20,}$/.test(nonce)&&/^[A-Za-z0-9_-]{20,}$/.test(sig)&&equal(sig,sign(`${exp}.${nonce}`)); }
export async function isAuthenticated(){ const c=await cookies(); return verifySessionValue(c.get(COOKIE)?.value); }
export function sessionCookie(value:string){ return {name:COOKIE,value,httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/',maxAge:TTL}; }
export function clearSessionCookie(){ return {name:COOKIE,value:'',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/',maxAge:0}; }
export function csrfCookie(value:string){ return {name:CSRF_COOKIE,value,httpOnly:false,secure:process.env.NODE_ENV==='production',sameSite:'strict' as const,path:'/',maxAge:TTL}; }
export function newCsrfToken(){return crypto.randomBytes(32).toString('base64url');}
export async function getCsrfToken(){const c=await cookies();return c.get(CSRF_COOKIE)?.value;}
export function requestOriginAllowed(request:Request){ const o=request.headers.get('origin'); if(!o)return false; const configured=process.env.PRMS_APP_ORIGIN; if(!configured)return false; try{return new URL(o).origin===new URL(configured).origin;}catch{return false;} }
export function requestCsrfAllowed(request:Request, token?:string){const header=request.headers.get('x-csrf-token');return !!token&&!!header&&equal(token,header);}
export function clientIp(request:Request){ return request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown'; }
export function bodyWithinLimit(request:Request,max=MAX_BODY_BYTES){ const v=request.headers.get('content-length'); return !v || (/^\d+$/.test(v)&&Number(v)<=max); }
export { MAX_BODY_BYTES, COOKIE, CSRF_COOKIE };
