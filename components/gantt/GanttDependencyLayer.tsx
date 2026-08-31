"use client";
import { GanttDependency, GanttTask } from "@/types/prms";

export function GanttDependencyLayer({
  tasks,
  dependencies,
  xFor,
  rowHeight,
  critical
}: {
  tasks: GanttTask[];
  dependencies: GanttDependency[];
  xFor: (d: string) => number;
  rowHeight: number;
  critical: Set<string>;
}) {
  return (
    <svg className="dependency-layer" width="100%" height={tasks.length * rowHeight}>
      <defs>
        <marker id="gantt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="currentColor" />
        </marker>
        <marker id="gantt-arrow-critical" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="var(--amber)" />
        </marker>
      </defs>
      {dependencies.filter(d => d.isActive).map(d => {
        const a = tasks.find(t => t.id === d.predecessorTaskId);
        const b = tasks.find(t => t.id === d.successorTaskId);
        if (!a || !b) return null;
        const isCritical = critical.has(a.id) && critical.has(b.id);
        const x1 = xFor(a.expectedEnd), y1 = tasks.indexOf(a) * rowHeight + rowHeight / 2;
        const x2 = xFor(b.expectedStart), y2 = tasks.indexOf(b) * rowHeight + rowHeight / 2;
        const dx = Math.max(18, Math.abs(x2 - x1) / 3);
        return (
          <path
            key={d.id}
            className={`dependency-path ${isCritical ? "critical" : ""}`}
            d={`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`}
            markerEnd={isCritical ? "url(#gantt-arrow-critical)" : "url(#gantt-arrow)"}
          />
        );
      })}
    </svg>
  );
}
