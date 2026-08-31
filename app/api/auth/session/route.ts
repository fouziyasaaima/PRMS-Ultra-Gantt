import { NextResponse } from "next/server";
import { isAuthenticated, getCsrfToken, csrfCookie, newCsrfToken } from "@/lib/web-auth";
export async function GET(request:Request){const authenticated=await isAuthenticated();const response=NextResponse.json({authenticated},{headers:{"Cache-Control":"no-store"}});if(authenticated&&!await getCsrfToken())response.cookies.set(csrfCookie(newCsrfToken()));return response;}
