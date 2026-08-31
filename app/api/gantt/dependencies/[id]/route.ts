import { prmsPut, prmsDelete, prmsGet, PrmsApiError } from "@/lib/prms-api";
import { requirePrmsAccess } from "@/lib/route-guard";
import { getProjectTaskIds, validProjectEid, validTaskId } from "@/lib/prms-scope";
import { GanttDependency } from "@/types/prms";

const TYPES = new Set(["FinishToStart", "StartToStart", "FinishToFinish", "StartToFinish"]);
const TYPE_TO_API: Record<string, number> = { FinishToStart: 0, StartToStart: 1, FinishToFinish: 2, StartToFinish: 3 };
const TYPE_FROM_API: Record<string, string> = { "0": "FinishToStart", "1": "StartToStart", "2": "FinishToFinish", "3": "StartToFinish" };

function projectId(request: Request) {
  const raw = new URL(request.url).searchParams.get("projectEid");
  return raw && /^\d{1,10}$/.test(raw) ? Number(raw) : NaN;
}

function normalize(v: any): GanttDependency | null {
  const id = Number(v?.id ?? v?.Id);
  const predecessorTaskId = String(v?.predecessorTaskId ?? v?.PredecessorTaskId ?? "");
  const successorTaskId = String(v?.successorTaskId ?? v?.SuccessorTaskId ?? "");
  const rawType = v?.dependencyType ?? v?.DependencyType ?? "";
  const dependencyType = TYPE_FROM_API[String(rawType)] ?? String(rawType);
  const lagDays = Number(v?.lagDays ?? v?.LagDays ?? 0);
  const isActive = Boolean(v?.isActive ?? v?.IsActive ?? true);
  if (!Number.isSafeInteger(id) || id <= 0 || !validTaskId(predecessorTaskId) || !validTaskId(successorTaskId) || !TYPES.has(dependencyType) || !Number.isInteger(lagDays)) return null;
  return { id, predecessorTaskId, successorTaskId, dependencyType: dependencyType as GanttDependency["dependencyType"], lagDays, isActive };
}

async function scoped(eid: number) {
  const ids = await getProjectTaskIds(eid);
  const all = await prmsGet<unknown[]>("/api/gantt/dependencies");
  return (all ?? []).map(normalize).filter((x): x is GanttDependency => !!x && x.isActive && ids.has(x.predecessorTaskId) && ids.has(x.successorTaskId));
}

export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requirePrmsAccess(request, true);
  if (auth) return auth;
  const eid = projectId(request);
  const raw = (await ctx.params).id;
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!validProjectEid(eid) || !Number.isSafeInteger(id) || id <= 0) return Response.json({ message: "Invalid dependency." }, { status: 400 });
  try {
    if (!(await scoped(eid)).some(x => x.id === id)) return Response.json({ message: "Dependency is outside the selected project." }, { status: 403 });
    const b = await request.json();
    if (typeof b?.dependencyType !== "string" || !TYPES.has(b.dependencyType) || !Number.isInteger(b?.lagDays) || b.lagDays < -3650 || b.lagDays > 3650) {
      return Response.json({ message: "Invalid dependency update." }, { status: 400 });
    }
    await prmsPut(`/api/gantt/dependencies/${id}`, { DependencyId: id, DependencyType: TYPE_TO_API[b.dependencyType], LagDays: b.lagDays });
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error("Dependency update failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return Response.json({ message: "Unable to update dependency." }, { status: 502 });
  }
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requirePrmsAccess(request, true);
  if (auth) return auth;
  const eid = projectId(request);
  const raw = (await ctx.params).id;
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!validProjectEid(eid) || !Number.isSafeInteger(id) || id <= 0) return Response.json({ message: "Invalid dependency." }, { status: 400 });
  try {
    if (!(await scoped(eid)).some(x => x.id === id)) return Response.json({ message: "Dependency is outside the selected project." }, { status: 403 });
    await prmsDelete(`/api/gantt/dependencies/${id}`);
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error("Dependency delete failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return Response.json({ message: "Unable to delete dependency." }, { status: 502 });
  }
}
