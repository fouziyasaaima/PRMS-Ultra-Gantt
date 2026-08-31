import { NextResponse } from "next/server";
import { prmsGet, prmsPost, prmsPut, prmsDelete, PrmsApiError } from "@/lib/prms-api";
import { requirePrmsAccess } from "@/lib/route-guard";

function id(v: string | null) { return v && /^\d{1,10}$/.test(v) ? Number(v) : NaN; }

export async function GET(request: Request) {
  const auth = await requirePrmsAccess(request); if (auth) return auth;
  const url = new URL(request.url);
  const eventId = id(url.searchParams.get("eventId"));
  const resourceId = id(url.searchParams.get("resourceId"));
  try {
    if (Number.isSafeInteger(eventId) && eventId > 0) return NextResponse.json((await prmsGet<unknown[]>(`/api/prms/list/member-resource/${eventId}`)) ?? []);
    if (Number.isSafeInteger(resourceId) && resourceId > 0) return NextResponse.json(await prmsGet<unknown>(`/api/prms/get/member-resource/${resourceId}`));
    return NextResponse.json({ message: "A valid eventId or resourceId is required." }, { status: 400 });
  } catch (e) {
    console.error("Member resource GET failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return NextResponse.json({ message: "Unable to load member resource." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const auth = await requirePrmsAccess(request, true); if (auth) return auth;
  try {
    const body = await request.json();
    if (!body || typeof body !== "object") return NextResponse.json({ message: "Invalid member resource." }, { status: 400 });
    const result = await prmsPost<unknown>("/api/prms/add/member-resource", body);
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    console.error("Member resource create failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return NextResponse.json({ message: "Unable to create member resource." }, { status: 502 });
  }
}

export async function PUT(request: Request) {
  const auth = await requirePrmsAccess(request, true); if (auth) return auth;
  try {
    const body = await request.json();
    if (!body || typeof body !== "object") return NextResponse.json({ message: "Invalid member resource." }, { status: 400 });
    await prmsPut("/api/prms/update/member-resource", body);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Member resource update failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return NextResponse.json({ message: "Unable to update member resource." }, { status: 502 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requirePrmsAccess(request, true); if (auth) return auth;
  const resourceId = id(new URL(request.url).searchParams.get("resourceId"));
  if (!Number.isSafeInteger(resourceId) || resourceId <= 0) return NextResponse.json({ message: "A valid resourceId is required." }, { status: 400 });
  try {
    await prmsDelete(`/api/prms/delete/member-resource/${resourceId}`);
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error("Member resource delete failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return NextResponse.json({ message: "Unable to delete member resource." }, { status: 502 });
  }
}
