import { prmsGet, prmsPost, prmsPut, prmsDelete, PrmsApiError } from "@/lib/prms-api";
import { GanttDependency } from "@/types/prms";
import { requirePrmsAccess } from "@/lib/route-guard";
import { getProjectTaskIds, validProjectEid, validTaskId } from "@/lib/prms-scope";

const TYPES = new Set(["FinishToStart", "StartToStart", "FinishToFinish", "StartToFinish"]);
const TYPE_FROM_API: Record<string, string> = { "0": "FinishToStart", "1": "StartToStart", "2": "FinishToFinish", "3": "StartToFinish" };
const TYPE_TO_API: Record<string, number> = { FinishToStart: 0, StartToStart: 1, FinishToFinish: 2, StartToFinish: 3 };

function projectId(request: Request) {
  const raw = new URL(request.url).searchParams.get("projectEid");
  return raw && /^\d{1,10}$/.test(raw) ? Number(raw) : NaN;
}

function validDependency(v: unknown): v is Omit<GanttDependency, "id"> {
  if (!v || typeof v !== "object") return false;
  const b = v as Record<string, unknown>;
  return validTaskId(b.predecessorTaskId)
    && validTaskId(b.successorTaskId)
    && b.predecessorTaskId !== b.successorTaskId
    && typeof b.dependencyType === "string"
    && TYPES.has(b.dependencyType)
    && typeof b.lagDays === "number"
    && Number.isInteger(b.lagDays)
    && b.lagDays >= -3650
    && b.lagDays <= 3650
    && b.isActive === true;
}

function normalizeDependency(v: any): GanttDependency | null {
  const id = Number(v?.id ?? v?.Id);
  const predecessorTaskId = String(v?.predecessorTaskId ?? v?.PredecessorTaskId ?? "");
  const successorTaskId = String(v?.successorTaskId ?? v?.SuccessorTaskId ?? "");
  const dependencyTypeRaw = v?.dependencyType ?? v?.DependencyType ?? "";
  const dependencyType = TYPE_FROM_API[String(dependencyTypeRaw)] ?? String(dependencyTypeRaw);
  const lagDays = Number(v?.lagDays ?? v?.LagDays ?? 0);
  const isActive = Boolean(v?.isActive ?? v?.IsActive ?? true);

  if (!Number.isSafeInteger(id) || id <= 0 || !validTaskId(predecessorTaskId) ||
      !validTaskId(successorTaskId) || !TYPES.has(dependencyType) ||
      !Number.isInteger(lagDays)) return null;

  return { id, predecessorTaskId, successorTaskId, dependencyType: dependencyType as GanttDependency["dependencyType"], lagDays, isActive };
}

async function getScopedDependencies(eid: number) {
  const ids = await getProjectTaskIds(eid);
  const all = await prmsGet<unknown[]>("/api/gantt/dependencies");
  return (all ?? [])
    .map(normalizeDependency)
    .filter((x): x is GanttDependency =>
      !!x && x.isActive && ids.has(x.predecessorTaskId) && ids.has(x.successorTaskId));
}

export async function GET(request: Request) {
  const auth = await requirePrmsAccess(request);
  if (auth) return auth;

  const eid = projectId(request);
  if (!validProjectEid(eid)) return Response.json({ message: "A valid projectEid is required." }, { status: 400 });

  try {
    const scoped = await getScopedDependencies(eid);
    return Response.json(scoped, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Dependency load failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return Response.json({ message: "Unable to load dependencies." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const auth = await requirePrmsAccess(request, true);
  if (auth) return auth;

  const eid = projectId(request);
  if (!validProjectEid(eid)) return Response.json({ message: "A valid projectEid is required." }, { status: 400 });

  try {
    const body = await request.json();
    if (!validDependency(body)) return Response.json({ message: "Invalid dependency." }, { status: 400 });

    const ids = await getProjectTaskIds(eid);
    if (!ids.has(body.predecessorTaskId) || !ids.has(body.successorTaskId)) {
      return Response.json({ message: "Dependency tasks are outside the selected project." }, { status: 403 });
    }

    const result = await prmsPost<{ id?: number; Id?: number }>("/api/gantt/dependencies", {
      PredecessorTaskId: body.predecessorTaskId,
      SuccessorTaskId: body.successorTaskId,
      DependencyType: TYPE_TO_API[body.dependencyType],
      LagDays: body.lagDays,
      IsActive: body.isActive
    });
    const id = Number(result?.id ?? result?.Id);
    if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ message: "Invalid dependency response." }, { status: 502 });

    return Response.json({ ...body, id }, { status: 201 });
  } catch (e) {
    console.error("Dependency create failed", e instanceof PrmsApiError ? e.status : "unexpected");
    return Response.json({ message: "Unable to create dependency." }, { status: 502 });
  }
}

