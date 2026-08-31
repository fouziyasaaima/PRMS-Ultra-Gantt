import { NextResponse } from "next/server";
import { prmsGet, PrmsApiError } from "@/lib/prms-api";
import { requirePrmsAccess } from "@/lib/route-guard";

export async function GET(request: Request) {
  const auth = await requirePrmsAccess(request); if (auth) return auth;
  try {
    const result = await prmsGet<unknown[]>("/api/prms/ListUsers");
    return NextResponse.json(result ?? [], { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Member users load failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return NextResponse.json({ message: "Unable to load PRMS users." }, { status: 502 });
  }
}
