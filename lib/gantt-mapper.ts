import { Actions, EventsData, GanttTask, GanttTaskState } from "@/types/prms";

/**
 * PRMS serializes SQL/.NET numeric fields as numbers in the normal case, but
 * some deployments/proxies can serialize them as numeric strings.  The Gantt
 * identity is always derived from the PRMS numeric ID and then normalized to
 * a real number before the task is created.
 */
function toEntityId(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const n = Number(value.trim());
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }

  return null;
}

function parseDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? new Date(value.getTime()) : null;
  }

  if (typeof value !== "string") return null;

  const raw = value.trim();
  if (!raw || raw.startsWith("0001-01-01")) return null;

  const d = new Date(raw);
  return Number.isFinite(d.getTime()) ? d : null;
}

function isoDate(value: unknown): string | undefined {
  const d = parseDate(value);
  return d ? d.toISOString() : undefined;
}

function fallbackStart(value: unknown): string {
  return isoDate(value) ?? new Date().toISOString();
}

function fallbackEnd(start: string): string {
  const d = parseDate(start) ?? new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString();
}

function status(value: unknown): GanttTaskState {
  const s = String(value ?? "Active").trim().toLowerCase().replace(/[_ -]/g, "");
  if (["completed", "complete", "closed", "done"].includes(s)) return "Closed";
  if (["delayed", "delay", "atrisk", "risk"].includes(s)) return "Delayed";
  if (["hold", "onhold", "paused"].includes(s)) return "Hold";
  return "Active";
}

function arrayFromResponse(input: unknown, keys: string[]): unknown[] {
  if (Array.isArray(input)) return input.filter(Boolean);

  if (input && typeof input === "object") {
    const obj = input as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) return obj[key].filter(Boolean);
    }
  }

  return [];
}

function normalizeEvents(input: unknown): EventsData[] {
  return arrayFromResponse(input, [
    "events", "Events", "data", "Data", "items", "Items", "result", "Result"
  ]) as EventsData[];
}

function normalizeActions(input: unknown): Actions[] {
  return arrayFromResponse(input, [
    "actions", "Actions", "data", "Data", "items", "Items", "result", "Result"
  ]) as Actions[];
}

function leafProgress(task: GanttTask): number {
  if (task.effectiveStatus === "Closed") return 100;
  if (task.effectiveStatus === "Hold") return 0;
  if (!task.actualStart) return 0;

  const start = parseDate(task.actualStart);
  const end = parseDate(task.actualEnd ?? task.expectedEnd);
  if (!start || !end) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (today <= start) return 0;
  if (today >= end) return 100;

  const total = end.getTime() - start.getTime();
  if (total <= 0) return 100;

  return Math.round(
    ((today.getTime() - start.getTime()) / total) * 1000
  ) / 10;
}

function buildEffectiveStatus(tasks: GanttTask[]) {
  const byId = new Map(tasks.map(task => [task.id, task]));
  const children = new Map<string, GanttTask[]>();

  for (const task of tasks) {
    if (!task.parentId) continue;

    const list = children.get(task.parentId) ?? [];
    list.push(task);
    children.set(task.parentId, list);
  }

  for (const task of tasks) {
    task.children = children.get(task.id) ?? [];
    task.hasChildren = task.children.length > 0;
  }

  const calculate = (task: GanttTask, stack = new Set<string>()): GanttTaskState => {
    if (!task.hasChildren) {
      const expectedEnd = parseDate(task.expectedEnd);
      const actualEnd = parseDate(task.actualEnd);

      if (task.status === "Closed") return "Closed";
      if (actualEnd && expectedEnd && actualEnd > expectedEnd) return "Delayed";
      if (!actualEnd && expectedEnd && new Date() > expectedEnd) return "Delayed";
      return task.status;
    }

    // Protect against malformed/cyclic hierarchy data from upstream.
    if (stack.has(task.id)) return task.status;
    const nextStack = new Set(stack);
    nextStack.add(task.id);

    const states = task.children.map(child => calculate(child, nextStack));
    if (states.some(s => s === "Delayed")) return "Delayed";
    if (states.length > 0 && states.every(s => s === "Closed")) return "Closed";
    if (states.length > 0 && states.every(s => s === "Hold")) return "Hold";
    return "Active";
  };

  const progress = (task: GanttTask, stack = new Set<string>()): number => {
    if (!task.hasChildren) return leafProgress(task);
    if (stack.has(task.id) || task.children.length === 0) return 0;

    const nextStack = new Set(stack);
    nextStack.add(task.id);

    const values = task.children.map(child => progress(child, nextStack));
    return Math.round(
      (values.reduce((sum, value) => sum + value, 0) / values.length) * 10
    ) / 10;
  };

  for (const task of tasks) {
    task.effectiveStatus = calculate(task);
    task.progress = progress(task);
  }

  const levelOf = (task: GanttTask, seen = new Set<string>()): number => {
    if (!task.parentId || !byId.has(task.parentId) || seen.has(task.id)) return 0;

    const nextSeen = new Set(seen);
    nextSeen.add(task.id);
    return 1 + levelOf(byId.get(task.parentId)!, nextSeen);
  };

  for (const task of tasks) {
    task.level = levelOf(task);
    task.isExpanded = true;
  }
}

export function mapPrmsToGanttTasks(
  eventsInput: unknown,
  actionsInput: unknown = []
): GanttTask[] {
  const events = normalizeEvents(eventsInput);
  const actions = normalizeActions(actionsInput);
  const mapped: GanttTask[] = [];

  for (const ev of events) {
    // IMPORTANT: EntityId is the numeric PRMS E_ID.  Gantt's actual React key
    // is the string E{EntityId}.  Do not use EntityId as the React key.
    const entityId = toEntityId(ev.e_ID);

    if (entityId === null) {
      console.warn("Skipping Event with invalid E_ID", ev);
      continue;
    }

    const actualStart = isoDate(ev.e_StartDate);
    const expectedStart = isoDate(ev.e_StartExpectedDay) ?? fallbackStart(ev.e_StartDate);
    const expectedEnd = isoDate(ev.e_EndExpectedDay) ?? fallbackEnd(expectedStart);
    const actualEnd = actualStart
      ? (isoDate(ev.e_FinishDate) ?? new Date().toISOString())
      : undefined;

    mapped.push({
      // SINGLE SOURCE OF GANTT IDENTITY
      id: `E${entityId}`,
      // Used only when processing PRMS operations such as edit/chat/update dates.
      entityId,
      isEvent: true,

      parentId: (() => {
        const parentId = toEntityId(ev.e_ID_Dependance);
        return parentId ? `E${parentId}` : undefined;
      })(),
      name: ev.e_Name ?? `Event ${entityId}`,
      expectedStart,
      expectedEnd,
      actualStart,
      actualEnd,
      children: [],
      level: 0,
      isExpanded: true,
      dependencies: [],
      resources: [],
      status: status(ev.status),
      effectiveStatus: status(ev.status),
      hasChildren: false,
      progress: 0
    });
  }

  for (const a of actions) {
    // IMPORTANT: Action EntityId is ID_Action; its Gantt ID is A{ID_Action}.
    const entityId = toEntityId(a.iD_Action);

    if (entityId === null) {
      console.warn("Skipping Action with invalid ID_Action", a);
      continue;
    }

    const actualStart = isoDate(a.start_Date);
    const expectedStart = isoDate(a.expectedStartDay) ?? fallbackStart(a.start_Date);
    const expectedEnd = isoDate(a.expectedEndDay) ?? fallbackEnd(expectedStart);
    const actualEnd = actualStart
      ? (isoDate(a.end_Date) ?? new Date().toISOString())
      : undefined;

    mapped.push({
      id: `A${entityId}`,
      entityId,
      isEvent: false,

      parentId: (() => {
        const parentId = toEntityId(a.e_Id);
        return parentId ? `E${parentId}` : undefined;
      })(),
      name: a.description ?? `Action ${entityId}`,
      expectedStart,
      expectedEnd,
      actualStart,
      actualEnd,
      children: [],
      level: 0,
      isExpanded: true,
      dependencies: [],
      resources: [],
      status: status(a.status),
      effectiveStatus: status(a.status),
      hasChildren: false,
      progress: 0
    });
  }

  // React requires stable unique keys.  Events and Actions are namespaced by
  // E/A, so E9150 and A9150 are intentionally different tasks. If upstream
  // returns the exact same record twice, keep the first one rather than
  // creating an unsupported duplicate React key.
  const unique = new Map<string, GanttTask>();
  for (const task of mapped) {
    if (!unique.has(task.id)) {
      unique.set(task.id, task);
    } else {
      console.warn("Skipping duplicate Gantt task ID", task.id);
    }
  }

  const result = [...unique.values()];
  buildEffectiveStatus(result);
  return result;
}
