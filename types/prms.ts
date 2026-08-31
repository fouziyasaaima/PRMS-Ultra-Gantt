export interface EventsData {
  e_ID: number | string;
  e_Name: string;
  e_StartDate: string;
  e_FinishDate?: string | null;
  e_StartExpectedDay?: string | null;
  e_EndExpectedDay?: string | null;
  e_ID_Dependance: number | string;
  status?: string | null;
}

export interface Actions {
  iD_Action: number | string;
  description: string;
  start_Date: string;
  end_Date?: string | null;
  expectedStartDay?: string | null;
  expectedEndDay?: string | null;
  e_Id: number | string;
  status?: string | null;
}

export type GanttTaskState = "Active" | "Hold" | "Closed" | "Delayed";

export interface GanttTask {
  id: string;
  entityId: number;
  isEvent: boolean;
  parentId?: string;
  name: string;

  expectedStart: string;
  expectedEnd: string;

  actualStart?: string;
  actualEnd?: string;

  children: GanttTask[];
  level: number;
  isExpanded: boolean;

  dependencies: GanttDependency[];
  resources: GanttTaskResource[];

  status: GanttTaskState;

  /** Equivalent to C# EffectiveStatus. */
  effectiveStatus: GanttTaskState;

  /** Equivalent to C# HasChildren. */
  hasChildren: boolean;

  /** Date/child-derived progress, 0..100. */
  progress: number;
}

export interface GanttTaskResource {
  id?: number;
  memberId?: number;
  name?: string;
  role?: string;
}

export type ResizeBar = "expected" | "actual";
export type ResizeSide = "start" | "end";

export type ZoomLevel = "day" | "week" | "month";

export type DependencyType =
  | "FinishToStart"
  | "StartToStart"
  | "FinishToFinish"
  | "StartToFinish";

export interface GanttDependency {
  id: number;
  predecessorTaskId: string;
  successorTaskId: string;
  dependencyType: DependencyType;
  lagDays: number;
  isActive: boolean;
}

export type GanttTool =
  | "edit"
  | "chat"
  | "meeting"
  | "memberResource"
  | "documents"
  | "todo"
  | "report"
  | "addAction"
  | "delete";

export interface ToolRequest {
  task: GanttTask;
  tool: GanttTool;
}
