"use client";
import { GanttTask, ResizeBar, ResizeSide } from "@/types/prms";

export function GanttTaskRow({
  task,
  rowHeight,
  xFor,
  onSelect,
  onDependencyStart,
  onResizeStart,
  dependencyTarget,
  isSelected,
  isCritical,
  isRippling,
  animationDelay
}: {
  task: GanttTask;
  rowIndex: number;
  rowHeight: number;
  xFor: (d: string) => number;
  onSelect: () => void;
  onDependencyStart: (p: "start" | "end", e: React.PointerEvent) => void;
  onResizeStart: (bar: ResizeBar, side: ResizeSide, e: React.PointerEvent) => void;
  dependencyTarget: "start" | "end" | null;
  isSelected: boolean;
  isCritical: boolean;
  isRippling: boolean;
  animationDelay: number;
}) {
  const type = task.isEvent ? "event" : "action";
  const left = xFor(task.expectedStart);
  const width = Math.max(8, xFor(task.expectedEnd) - left);
  const actualLeft = task.actualStart ? xFor(task.actualStart) : 0;
  const actualWidth = task.actualStart && task.actualEnd ? Math.max(8, xFor(task.actualEnd) - actualLeft) : 0;
  const risky = task.effectiveStatus === "Delayed";

  return (
    <div className="gantt-row" style={{ height: rowHeight }}>
      <div className="gantt-label" onClick={onSelect}>
        <span className={`entity-badge ${type}`}>{type === "event" ? "E" : "A"}</span>
        <span className="name">{task.name}</span>
        {isCritical && <span className="cp-dot" title="On critical path" />}
      </div>

      <div className="gantt-track">
        <div className="gantt-bar-shadow" style={{ left, width }} />

        <div
          className={[
            "gantt-strip",
            task.effectiveStatus.toLowerCase(),
            isCritical ? "critical" : "",
            isSelected ? "selected" : "",
            risky ? "risk-pulse" : "",
            isRippling ? "rippling" : ""
          ].join(" ").trim()}
          style={{ left, width, animationDelay: `${animationDelay}ms` }}
          onClick={onSelect}
        >
          <div className="gantt-strip-progress" style={{ width: `${Math.max(0, Math.min(100, task.progress))}%` }} />
          <span className="gantt-strip-label">{task.name}</span>
          <button className="resize-handle left"
            onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onResizeStart("expected", "start", e); }} />
          <button className="resize-handle right"
            onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onResizeStart("expected", "end", e); }} />
        </div>

        {actualWidth > 0 && (
          <div className="gantt-actual" style={{ left: actualLeft, width: actualWidth }}>
            <div className="progress" style={{ width: `${Math.max(0, Math.min(100, task.progress))}%` }} />
            <button className="resize-handle actual-left"
              onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onResizeStart("actual", "start", e); }} />
            <button className="resize-handle actual-right"
              onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onResizeStart("actual", "end", e); }} />
          </div>
        )}

        <button
          className={`dependency-dot ${dependencyTarget === "start" ? "target" : ""}`}
          style={{ left }}
          onPointerDown={e => onDependencyStart("start", e)}
          title="Dependency from start"
        />
        <button
          className={`dependency-dot ${dependencyTarget === "end" ? "target" : ""}`}
          style={{ left: left + width }}
          onPointerDown={e => onDependencyStart("end", e)}
          title="Dependency from finish"
        />
      </div>
    </div>
  );
}
