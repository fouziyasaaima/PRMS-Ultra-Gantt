import { GanttDependency, GanttTask } from "@/types/prms";

const DAY_MS = 86400000;

export interface CriticalPathResult {
  critical: Set<string>;
  slackDays: Record<string, number>;
}

/**
 * Forward/backward pass CPM over expected dates.
 * Tasks with zero slack are on the critical path.
 */
export function computeCriticalPath(
  tasks: GanttTask[],
  dependencies: GanttDependency[]
): CriticalPathResult {
  if (!tasks.length) return { critical: new Set(), slackDays: {} };

  const byId = new Map(tasks.map(t => [t.id, t]));
  const duration = (id: string) => {
    const t = byId.get(id)!;
    return Math.max(1, Math.round((new Date(t.expectedEnd).getTime() - new Date(t.expectedStart).getTime()) / DAY_MS));
  };

  const active = dependencies.filter(d => d.isActive && byId.has(d.predecessorTaskId) && byId.has(d.successorTaskId));
  const incoming = new Map<string, GanttDependency[]>();
  const outgoing = new Map<string, GanttDependency[]>();
  tasks.forEach(t => { incoming.set(t.id, []); outgoing.set(t.id, []); });
  active.forEach(d => { incoming.get(d.successorTaskId)!.push(d); outgoing.get(d.predecessorTaskId)!.push(d); });

  // Use the visible schedule order as a stable topological approximation.
  // Cyclic links are ignored for CPM propagation so a malformed graph cannot lock the UI.
  const order = [...tasks].sort((a, b) => new Date(a.expectedStart).getTime() - new Date(b.expectedStart).getTime()).map(t => t.id);
  const es: Record<string, number> = {};
  const ef: Record<string, number> = {};
  const constraintStart = (d: GanttDependency, predId: string, succId: string) => {
    const lag = d.lagDays || 0;
    const pd = duration(predId);
    const sd = duration(succId);
    switch (d.dependencyType) {
      case "StartToStart": return es[predId] + lag;
      case "FinishToFinish": return ef[predId] + lag - sd;
      case "StartToFinish": return es[predId] + lag - sd;
      default: return ef[predId] + lag;
    }
  };

  order.forEach(id => {
    const t = byId.get(id)!;
    let start = 0;
    for (const d of incoming.get(id) || []) {
      if (es[d.predecessorTaskId] === undefined) continue;
      start = Math.max(start, constraintStart(d, d.predecessorTaskId, id));
    }
    es[id] = start;
    ef[id] = start + duration(id);
  });

  const projectEnd = Math.max(...tasks.map(t => ef[t.id] ?? duration(t.id)));
  const lf: Record<string, number> = {};
  const ls: Record<string, number> = {};
  const constraintFinish = (d: GanttDependency, predId: string, succId: string) => {
    const lag = d.lagDays || 0;
    const pd = duration(predId);
    const sd = duration(succId);
    switch (d.dependencyType) {
      case "StartToStart": return ls[succId] - lag + pd;
      case "FinishToFinish": return lf[succId] - lag;
      case "StartToFinish": return lf[succId] - lag + pd;
      default: return ls[succId] - lag;
    }
  };

  [...order].reverse().forEach(id => {
    const t = byId.get(id)!;
    let finish = projectEnd;
    for (const d of outgoing.get(id) || []) {
      if (ls[d.successorTaskId] === undefined && lf[d.successorTaskId] === undefined) continue;
      finish = Math.min(finish, constraintFinish(d, id, d.successorTaskId));
    }
    lf[id] = finish;
    ls[id] = finish - duration(id);
  });

  const slackDays: Record<string, number> = {};
  const critical = new Set<string>();
  tasks.forEach(t => {
    const slack = Math.max(0, ls[t.id] - es[t.id]);
    slackDays[t.id] = slack;
    if (slack <= 0.001) critical.add(t.id);
  });
  return { critical, slackDays };
}

/**
 * Given a task whose expected end just shifted by `deltaDays`, return the ids of
 * direct successors that should cascade by the same delta (finish-to-start only).
 */
export function directSuccessors(
  taskId: string,
  dependencies: GanttDependency[]
): string[] {
  return dependencies
    .filter(d => d.isActive && d.predecessorTaskId === taskId && d.dependencyType === "FinishToStart")
    .map(d => d.successorTaskId);
}
