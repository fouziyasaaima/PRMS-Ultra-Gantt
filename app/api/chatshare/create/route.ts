import { NextResponse } from "next/server";
import { prmsPost, PrmsApiError } from "@/lib/prms-api";
import { requirePrmsAccess } from "@/lib/route-guard";

export async function POST(request: Request) {
  const auth = await requirePrmsAccess(request, true);
  if (auth) return auth;
  try {
    const body = await request.json();
    const NoteId = Number(body?.NoteId);
    const IsEvent = body?.IsEvent;
    const AgendaId = Number(body?.AgendaId ?? 0);
    if (!Number.isSafeInteger(NoteId) || NoteId <= 0 || typeof IsEvent !== "boolean" || !Number.isSafeInteger(AgendaId) || AgendaId < 0) {
      return NextResponse.json({ message: "Invalid chat share request." }, { status: 400 });
    }
    const result = await prmsPost<unknown>("/api/chatshare/create", { NoteId, IsEvent, AgendaId });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Chat share creation failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return NextResponse.json({ message: "Unable to create chat share." }, { status: 502 });
  }
}
