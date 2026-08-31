import { NextResponse } from "next/server";
import { clearSessionCookie, requestOriginAllowed, getCsrfToken, requestCsrfAllowed } from "@/lib/web-auth";
export async function POST(request:Request){if(!requestOriginAllowed(request))return NextResponse.json({message:"Invalid request origin."},{status:403});if(!requestCsrfAllowed(request,await getCsrfToken()))return NextResponse.json({message:"Invalid CSRF token."},{status:403});const r=NextResponse.json({authenticated:false},{headers:{"Cache-Control":"no-store"}});r.cookies.set(clearSessionCookie());return r;}
