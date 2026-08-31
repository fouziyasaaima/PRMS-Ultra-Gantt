import { prmsPut, PrmsApiError } from "@/lib/prms-api";
import { requirePrmsAccess } from "@/lib/route-guard";

function validDate(v: unknown): v is string {
  return typeof v === "string" && v.length <= 40 && Number.isFinite(new Date(v).getTime());
}

export async function PUT(request: Request) {
  const auth = await requirePrmsAccess(request, true);
  if (auth) return auth;

  try {
    const body = await request.json();
    const Id = Number(body?.Id);
    const IsAction = body?.IsAction;
    const StartDate = body?.StartDate;
    const EndDate = body?.EndDate;

    if (!Number.isSafeInteger(Id) || Id <= 0 ||
        typeof IsAction !== "boolean" ||
        !validDate(StartDate) || !validDate(EndDate) ||
        new Date(StartDate).getTime() >= new Date(EndDate).getTime()) {
      return Response.json({ message: "Invalid date update." }, { status: 400 });
    }

    // Exact PRMS DatesDto: Id, IsAction, StartDate, EndDate.
    await prmsPut("/api/prms/UpdateExpectedDates", { Id, IsAction, StartDate, EndDate });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("Expected date update failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return Response.json({ message: "Unable to persist dates." }, { status: 502 });
  }
}
