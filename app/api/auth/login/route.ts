import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createSessionValue, sessionCookie, csrfCookie, newCsrfToken, clientIp, requestOriginAllowed, bodyWithinLimit, MAX_BODY_BYTES } from "@/lib/web-auth";
const attempts=new Map<string,{count:number;resetAt:number}>(); const WINDOW=15*60*1000; const LIMIT=10; const MAX_TRACKED=5000;
function prune(now:number){ if(attempts.size<=MAX_TRACKED)return; for(const [k,v] of attempts){if(v.resetAt<=now)attempts.delete(k); if(attempts.size<=MAX_TRACKED)break;} }
function allowed(ip:string){const now=Date.now(); prune(now); const a=attempts.get(ip); if(!a||a.resetAt<=now){attempts.set(ip,{count:1,resetAt:now+WINDOW});return true;} if(a.count>=LIMIT)return false; a.count++; return true;}
function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y);}
export async function POST(request:Request){
 if(!bodyWithinLimit(request,MAX_BODY_BYTES))return NextResponse.json({message:"Request too large."},{status:413,headers:{"Cache-Control":"no-store"}});
 if(!requestOriginAllowed(request))return NextResponse.json({message:"Invalid request origin."},{status:403,headers:{"Cache-Control":"no-store"}});
 if(!allowed(clientIp(request)))return NextResponse.json({message:"Too many login attempts. Try again later."},{status:429,headers:{"Cache-Control":"no-store"}});
 const configured=process.env.PRMS_WEB_ACCESS_KEY; if(!configured||configured.length<24)return NextResponse.json({message:"Website authentication is not configured."},{status:503,headers:{"Cache-Control":"no-store"}});
 let body:unknown; try{body=await request.json();}catch{return NextResponse.json({message:"Invalid JSON."},{status:400,headers:{"Cache-Control":"no-store"}});}
 const key=body&&typeof body==='object'&&'accessKey' in body?(body as {accessKey?:unknown}).accessKey:undefined;
 if(typeof key!=='string'||key.length>512||!equal(key,configured))return NextResponse.json({message:"Invalid access key."},{status:401,headers:{"Cache-Control":"no-store"}});
 const response=NextResponse.json({authenticated:true},{headers:{"Cache-Control":"no-store"}}); response.cookies.set(sessionCookie(createSessionValue())); response.cookies.set(csrfCookie(newCsrfToken())); return response;
}
