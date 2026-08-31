import { GanttDependency, GanttTask, ResizeBar } from "@/types/prms";

async function jsonError(r: Response) {
  try {
    const d = await r.json();
    return typeof d?.message === "string" ? d.message : `Request failed (${r.status}).`;
  } catch {
    return `Request failed (${r.status}).`;
  }
}

function csrf() {
  return document.cookie.split("; ")
    .find(v => v.startsWith("prms_csrf="))
    ?.split("=")
    .slice(1)
    .join("=") || "";
}

function headers() {
  return {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrf(),
    Accept: "application/json"
  };
}

export async function getDependencies(projectEid: number): Promise<GanttDependency[]> {
  const r = await fetch(`/api/gantt/dependencies?projectEid=${encodeURIComponent(projectEid)}`, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store"
  });
  if (!r.ok) throw new Error(await jsonError(r));
  const data = await r.json();
  return Array.isArray(data) ? data : [];
}

export async function createDependency(
  projectEid: number,
  d: Omit<GanttDependency, "id">
): Promise<GanttDependency> {
  const r = await fetch(`/api/gantt/dependencies?projectEid=${encodeURIComponent(projectEid)}`, {
    method: "POST",
    headers: headers(),
    credentials: "same-origin",
    body: JSON.stringify(d)
  });
  if (!r.ok) throw new Error(await jsonError(r));

  const result = await r.json();
  const id = Number(result?.id ?? result?.Id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("PRMS returned an invalid dependency ID.");
  }
  return { ...d, id };
}

export async function updateDependency(
  projectEid: number,
  dependency: GanttDependency
): Promise<void> {
  const r = await fetch(
    `/api/gantt/dependencies/${encodeURIComponent(dependency.id)}?projectEid=${encodeURIComponent(projectEid)}`,
    {
      method: "PUT",
      headers: headers(),
      credentials: "same-origin",
      body: JSON.stringify({
        dependencyType: dependency.dependencyType,
        lagDays: dependency.lagDays,
        isActive: dependency.isActive
      })
    }
  );
  if (!r.ok) throw new Error(await jsonError(r));
}

export async function deleteDependency(projectEid: number, dependencyId: number): Promise<void> {
  const r = await fetch(
    `/api/gantt/dependencies/${encodeURIComponent(dependencyId)}?projectEid=${encodeURIComponent(projectEid)}`,
    {
      method: "DELETE",
      headers: headers(),
      credentials: "same-origin"
    }
  );
  if (!r.ok) throw new Error(await jsonError(r));
}

export interface DatesDto {
  Id: number;
  IsAction: boolean;
  StartDate: string | null;
  EndDate: string | null;
}

/**
 * Persists either Actual or Expected dates using the exact PRMS payload:
 * { Id, StartDate, EndDate }.
 */
export async function updateTaskDates(
  bar: ResizeBar,
  task: Pick<GanttTask, "entityId" | "isEvent"> & { startDate: string; endDate: string }
): Promise<void> {
  // The browser calls same-origin BFF routes. No projectEid query is sent:
  // the PRMS DatesDto itself carries Id + IsAction + dates.
  const endpoint = bar === "actual"
    ? "/api/prms/UpdateActualDates"
    : "/api/prms/UpdateExpectedDates";

  const r = await fetch(endpoint, {
    method: "PUT",
    headers: headers(),
    credentials: "same-origin",
    body: JSON.stringify({
      Id: task.entityId,
      IsAction: !task.isEvent,
      StartDate: task.startDate,
      EndDate: task.endDate
    })
  });

  if (!r.ok) throw new Error(await jsonError(r));
}

export async function rescheduleTask(
  task: Pick<GanttTask, "entityId" | "isEvent" | "expectedStart" | "expectedEnd">
): Promise<void> {
  return updateTaskDates("expected", {
    entityId: task.entityId,
    isEvent: task.isEvent,
    startDate: task.expectedStart,
    endDate: task.expectedEnd
  });
}
