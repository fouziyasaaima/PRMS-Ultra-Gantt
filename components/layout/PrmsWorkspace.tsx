"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowRight, BarChart3, Bell, CalendarDays, CheckCircle2, ChevronRight,
  CircleDot, Clock3, Command, FileText, Flag, Gauge, Layers3, Link2, Menu, MessageCircle,
  MoreHorizontal, PanelLeft, Play, RefreshCw, Search, ShieldCheck, Sparkles, Target, Users, X, Zap,
  Bot, BrainCircuit, GitBranch, SlidersHorizontal, Wand2, AlertTriangle, Network, Radio,
  RotateCcw, Crosshair, Timer, Boxes, Eye, Maximize2, Settings2, Rocket
} from "lucide-react";
import { Actions, EventsData, GanttDependency, GanttTask, ZoomLevel } from "@/types/prms";
import { mapPrmsToGanttTasks } from "@/lib/gantt-mapper";
import { computeCriticalPath } from "@/lib/critical-path";
import { createDependency, getDependencies, updateTaskDates } from "@/lib/client-api";
import { LoginGate } from "@/components/auth/LoginGate";
import { ChatDialog } from "@/components/chat/ChatDialog";
import { MemberResourcePanel } from "@/components/member/MemberResourcePanel";

const ROW = 54;
const DAY_WIDTH: Record<ZoomLevel, number> = { day: 52, week: 34, month: 15 };

type ResizeDrag = { id: string; bar: "expected" | "actual"; side: "start" | "end"; x: number; original: GanttTask };
type LinkDrag = { taskId: string; side: "start" | "end"; x: number; y: number };

function safeDate(value: string) {
  const d = new Date(value);
  return Number.isFinite(d.getTime()) ? d : null;
}
function fmtDate(value?: string) {
  const d = value ? safeDate(value) : null;
  return d ? d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—";
}
function clamp(n: number, a = 0, b = 100) { return Math.max(a, Math.min(b, n)); }
function daysBetween(a: string, b: string) {
  return Math.max(1, Math.ceil((new Date(b).getTime() - new Date(a).getTime()) / 86400000));
}

export function PrmsWorkspace({
  eid: initialEid,
  authenticated: initialAuthenticated,
  initialTasks,
  initialError
}: {
  eid: number;
  authenticated: boolean;
  initialTasks: { events: EventsData[]; actions: Actions[] };
  initialError: string;
}) {
  const router = useRouter();
  const [eid, setEid] = useState(initialEid);
  const [eidInput, setEidInput] = useState(String(initialEid));
  const [tasks, setTasks] = useState<GanttTask[]>(() => mapPrmsToGanttTasks(initialTasks.events, initialTasks.actions));
  const [dependencies, setDependencies] = useState<GanttDependency[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<ZoomLevel>("week");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [headerPanel, setHeaderPanel] = useState<"notifications" | "search" | null>(null);
  const [footerOpen, setFooterOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "critical" | "delayed">("all");
  const [drag, setDrag] = useState<ResizeDrag | null>(null);
  const [linkDrag, setLinkDrag] = useState<LinkDrag | null>(null);
  const [dependencyType, setDependencyType] = useState<GanttDependency["dependencyType"]>("FinishToStart");
  const [pulse, setPulse] = useState(0);
  const [aiOpen, setAiOpen] = useState(true);
  const [scenario, setScenario] = useState<"live" | "optimized" | "recovery">("live");
  const [focusMode, setFocusMode] = useState(false);
  const [autoPilot, setAutoPilot] = useState(false);
  const [showNetwork, setShowNetwork] = useState(false);
  const [orbitLens, setOrbitLens] = useState(false);
  const [featurePanel, setFeaturePanel] = useState<"chat" | "members" | null>(null);

  const DAY = DAY_WIDTH[zoom];
  const selected = tasks.find(t => t.id === selectedId) ?? null;
  const criticalResult = useMemo(() => computeCriticalPath(tasks, dependencies), [tasks, dependencies]);
  const critical = criticalResult.critical;

  useEffect(() => {
    setTasks(mapPrmsToGanttTasks(initialTasks.events, initialTasks.actions));
    setError(initialError);
    setLoading(false);
    setEid(initialEid);
    setEidInput(String(initialEid));
    setPulse(p => p + 1);
  }, [initialEid, initialTasks, initialError]);

  useEffect(() => {
    const timer = window.setInterval(() => setPulse(p => p + 1), 8000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!authenticated || !eid) return;
    getDependencies(eid)
      .then(ds => { if (!cancelled) setDependencies(ds); })
      .catch(err => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load dependencies.");
      });
    return () => { cancelled = true; };
  }, [authenticated, eid]);

  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter(t =>
      (!q || `${t.id} ${t.name}`.toLowerCase().includes(q)) &&
      (filter === "all" || (filter === "critical" ? critical.has(t.id) : t.effectiveStatus === "Delayed"))
    );
  }, [tasks, query, filter, critical]);

  const range = useMemo(() => {
    const source = visibleTasks.length ? visibleTasks : tasks;
    if (!source.length) {
      const now = new Date(); now.setHours(0, 0, 0, 0);
      return { start: now, days: 30 };
    }
    const starts = source.flatMap(t => [t.expectedStart, t.actualStart])
      .map(v => v ? new Date(v).getTime() : NaN)
      .filter(Number.isFinite);
    const ends = source.flatMap(t => [t.expectedEnd, t.actualEnd])
      .map(v => v ? new Date(v).getTime() : NaN)
      .filter(Number.isFinite);
    const start = new Date(Math.min(...starts)); start.setDate(start.getDate() - 3); start.setHours(0,0,0,0);
    const end = new Date(Math.max(...ends)); end.setDate(end.getDate() + 10); end.setHours(0,0,0,0);
    return { start, days: Math.max(30, Math.min(540, Math.ceil((end.getTime() - start.getTime()) / 86400000))) };
  }, [visibleTasks, tasks]);

  const xFor = useCallback((date: string) =>
    (new Date(date).getTime() - range.start.getTime()) / 86400000 * DAY, [range.start, DAY]);
  const timelineWidth = range.days * DAY;
  const todayX = xFor(new Date().toISOString());

  function chooseEid() {
    const n = Number(eidInput);
    if (Number.isSafeInteger(n) && n > 0 && n <= 2147483647) {
      setLoading(true);
      router.push(`/?eid=${n}`);
    }
  }

  function beginResize(task: GanttTask, bar: "expected" | "actual", side: "start" | "end", e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (bar === "actual" && !task.actualStart) return;
    setDrag({ id: task.id, bar, side, x: e.clientX, original: { ...task } });
  }

  function addDaysIso(value: string, days: number): string {
    const d = new Date(value);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  }

  function applyConstraint(pred: GanttTask, succ: GanttTask, type: GanttDependency["dependencyType"], lagDays: number, bar: "expected" | "actual"): GanttTask | null {
    const pStart = safeDate(bar === "actual" ? pred.actualStart : pred.expectedStart);
    const pEnd = safeDate(bar === "actual" ? pred.actualEnd : pred.expectedEnd);
    const sStart = safeDate(bar === "actual" ? succ.actualStart : succ.expectedStart);
    const sEnd = safeDate(bar === "actual" ? succ.actualEnd : succ.expectedEnd);
    if (!pStart || !pEnd || !sStart || !sEnd) return null;

    const duration = Math.max(86400000, sEnd.getTime() - sStart.getTime());
    let nextStart = sStart.getTime();
    let nextEnd = sEnd.getTime();

    if (type === "FinishToStart") {
      nextStart = pEnd.getTime() + lagDays * 86400000;
      nextEnd = nextStart + duration;
    } else if (type === "StartToStart") {
      nextStart = pStart.getTime() + lagDays * 86400000;
      nextEnd = nextStart + duration;
    } else if (type === "FinishToFinish") {
      nextEnd = pEnd.getTime() + lagDays * 86400000;
      nextStart = nextEnd - duration;
    } else {
      nextEnd = pStart.getTime() + lagDays * 86400000;
      nextStart = nextEnd - duration;
    }

    if (bar === "actual") {
      return {
        ...succ,
        actualStart: new Date(nextStart).toISOString(),
        actualEnd: new Date(nextEnd).toISOString()
      };
    }

    return {
      ...succ,
      expectedStart: new Date(nextStart).toISOString(),
      expectedEnd: new Date(nextEnd).toISOString()
    };
  }

  function propagateDependencies(sourceId: string, baseTasks: GanttTask[], bar: "expected" | "actual", dependencyList: GanttDependency[] = dependencies) {
    const result = [...baseTasks];
    const visited = new Set<string>();

    function visit(predecessorId: string) {
      if (visited.has(predecessorId)) return;
      visited.add(predecessorId);

      const predecessor = result.find(t => t.id === predecessorId);
      if (!predecessor) return;

      for (const dep of dependencyList.filter(d => d.isActive && d.predecessorTaskId === predecessorId)) {
        const index = result.findIndex(t => t.id === dep.successorTaskId);
        if (index < 0) continue;

        const successor = result[index];
        const changed = applyConstraint(predecessor, successor, dep.dependencyType, dep.lagDays, bar);
        if (!changed) continue;

        const oldStart = bar === "actual" ? successor.actualStart : successor.expectedStart;
        const oldEnd = bar === "actual" ? successor.actualEnd : successor.expectedEnd;
        const newStart = bar === "actual" ? changed.actualStart : changed.expectedStart;
        const newEnd = bar === "actual" ? changed.actualEnd : changed.expectedEnd;

        if (oldStart !== newStart || oldEnd !== newEnd) {
          result[index] = changed;
          visit(successor.id);
        }
      }
    }

    visit(sourceId);
    return result;
  }

  async function persistChangedTasks(
    before: GanttTask[],
    after: GanttTask[],
    bar: "expected" | "actual"
  ) {
    const changed = after.filter((t, i) => {
      const b = before[i];
      if (!b) return false;
      return bar === "actual"
        ? b.actualStart !== t.actualStart || b.actualEnd !== t.actualEnd
        : b.expectedStart !== t.expectedStart || b.expectedEnd !== t.expectedEnd;
    });

    if (!changed.length) return;

    try {
      await Promise.all(changed.map(t => {
        const start = bar === "actual" ? t.actualStart : t.expectedStart;
        const end = bar === "actual" ? t.actualEnd : t.expectedEnd;
        if (!start || !end) return Promise.resolve();
        return updateTaskDates(bar, {
          entityId: t.entityId,
          isEvent: t.isEvent,
          startDate: start,
          endDate: end
        });
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to persist ${bar} dates.`);
    }
  }

  useEffect(() => {
    if (!drag) return;

    function move(e: PointerEvent) {
      const delta = Math.round((e.clientX - drag.x) / DAY);
      if (!delta) return;

      setDrag(d => d ? ({ ...d, x: e.clientX }) : null);

      setTasks(current => {
        const before = current;
        const next = current.map(t => {
          if (t.id !== drag.id) return t;

          const start = safeDate(drag.bar === "actual" ? t.actualStart : t.expectedStart);
          const end = safeDate(drag.bar === "actual" ? t.actualEnd : t.expectedEnd);
          if (!start || !end) return t;

          if (drag.side === "start") {
            const n = addDaysIso(start.toISOString(), delta);
            const nd = safeDate(n);
            if (!nd || nd >= end) return t;
            return drag.bar === "actual"
              ? { ...t, actualStart: n }
              : { ...t, expectedStart: n };
          }

          const n = addDaysIso(end.toISOString(), delta);
          const nd = safeDate(n);
          if (!nd || nd <= start) return t;
          return drag.bar === "actual"
            ? { ...t, actualEnd: n }
            : { ...t, expectedEnd: n };
        });

        return propagateDependencies(drag.id, next, drag.bar);
      });
    }

    async function up() {
      const id = drag.id;
      const bar = drag.bar;
      setDrag(null);

      const current = tasks;
      const propagated = propagateDependencies(id, current, bar);

      // Include the resized source task itself in the persistence comparison.
      const before = current.map(t =>
        t.id === drag.original.id ? drag.original : t
      );

      setTasks(propagated);
      await persistChangedTasks(before, propagated, bar);
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [drag, DAY, eid, dependencies]);

  function beginLink(task: GanttTask, side: "start" | "end", e: React.PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    setLinkDrag({
      taskId: task.id,
      side,
      x: e.clientX,
      y: e.clientY
    });
  }

  useEffect(() => {
    if (!linkDrag) return;

    function move(e: PointerEvent) {
      // The drag line is rendered from the source port to the live pointer.
      setLinkDrag(v => v ? { ...v, x: e.clientX, y: e.clientY } : null);
    }

    async function up(e: PointerEvent) {
      const source = linkDrag.taskId;
      const target = findTaskAtPointer(e.clientX, e.clientY);

      setLinkDrag(null);

      if (!target || target.id === source) return;

      if (dependencies.some(d =>
        d.isActive &&
        d.predecessorTaskId === source &&
        d.successorTaskId === target.id)) {
        setError("That dependency already exists.");
        return;
      }

      try {
        const d = await createDependency(eid, {
          predecessorTaskId: source,
          successorTaskId: target.id,
          dependencyType,
          lagDays: 0,
          isActive: true
        });

        setDependencies(ds => [...ds, d]);

        // Enforce the new dependency immediately and persist every
        // successor date that moves as a result.
        const before = tasks;
        const predecessor = before.find(t => t.id === source);
        const successorIndex = before.findIndex(t => t.id === target.id);

        if (predecessor && successorIndex >= 0) {
          const successor = before[successorIndex];
          const changed = applyConstraint(
            predecessor,
            successor,
            dependencyType,
            0,
            "expected"
          );

          if (changed) {
            const next = [...before];
            next[successorIndex] = changed;

            const scheduled = propagateDependencies(
              target.id,
              next,
              "expected",
              [...dependencies, d]
            );

            setTasks(scheduled);
            await persistChangedTasks(before, scheduled, "expected");
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to create dependency.");
      }
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [linkDrag, eid, dependencyType, dependencies, tasks]);

  function findTaskAtPointer(clientX: number, clientY: number): GanttTask | null {
    const elements = document.elementsFromPoint(clientX, clientY);
    for (const el of elements) {
      const row = (el as HTMLElement).closest(".gantt-row") as HTMLElement | null;
      if (!row) continue;
      const id = row.dataset.taskId;
      if (!id) continue;
      return visibleTasks.find(t => t.id === id) ?? tasks.find(t => t.id === id) ?? null;
    }

    // Fallback to row geometry.
    const rows = Array.from(document.querySelectorAll<HTMLElement>(".gantt-row"));
    const hit = rows.find(row => {
      const r = row.getBoundingClientRect();
      return clientY >= r.top && clientY <= r.bottom;
    });
    const id = hit?.dataset.taskId;
    return id ? (visibleTasks.find(t => t.id === id) ?? tasks.find(t => t.id === id) ?? null) : null;
  }

  async function logout() {
    const csrf = document.cookie.split("; ").find(v => v.startsWith("prms_csrf="))?.split("=").slice(1).join("=") || "";
    await fetch("/api/auth/logout", {
      method: "POST", headers: { "X-CSRF-Token": csrf }, credentials: "same-origin"
    }).catch(() => undefined);
    setAuthenticated(false);
    router.refresh();
  }

  function optimizePreview() {
    setScenario("optimized");
    setAiOpen(true);
  }

  const orbitRelated = useMemo(() => {
    if (!orbitLens || !selectedId) return null;
    const related = new Set<string>([selectedId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const d of dependencies) {
        if (!d.isActive) continue;
        if (related.has(d.predecessorTaskId) && !related.has(d.successorTaskId)) {
          related.add(d.successorTaskId); changed = true;
        }
        if (related.has(d.successorTaskId) && !related.has(d.predecessorTaskId)) {
          related.add(d.predecessorTaskId); changed = true;
        }
      }
    }
    return related;
  }, [orbitLens, selectedId, dependencies]);

  if (!authenticated) return <LoginGate onAuthenticated={() => { setAuthenticated(true); router.refresh(); }} />;

  const completed = tasks.filter(t => t.effectiveStatus === "Closed").length;
  const delayed = tasks.filter(t => t.effectiveStatus === "Delayed").length;
  const criticalCount = critical.size;
  const progress = tasks.length ? Math.round(tasks.reduce((s,t) => s + clamp(t.progress), 0) / tasks.length) : 0;
  const health = tasks.length ? clamp(Math.round(100 - delayed * 5 - criticalCount * 2 + progress * .05)) : 100;
  const riskScore = clamp(Math.round(delayed * 8 + criticalCount * 2));
  const scenarioDelta = scenario === "optimized" ? -Math.max(2, Math.round(tasks.length * .7)) : scenario === "recovery" ? -Math.max(1, Math.round(tasks.length * .35)) : 0;

  return (
    <div className={`prms-app ultra-app ${focusMode ? "focus-mode" : ""}`}>
      <div className="ambient-grid" aria-hidden="true" />

      <aside className={`sidebar ${sidebarOpen ? "expanded" : "collapsed"}`}>
        <div className="brand">
          <div className="brand-mark"><span>P</span><i /></div>
          {sidebarOpen && <div><strong>PRMS</strong><small>PROJECT INTELLIGENCE OS</small></div>}
        </div>

        <nav className="icon-rail" aria-label="PRMS navigation">
          {[
            [BarChart3,"Command Gantt","LIVE"],
            [Layers3,"Portfolio",""],
            [Target,"Milestones",""],
            [Users,"Resources",""],
            [MessageCircle,"Collaboration",""],
            [FileText,"Documents",""]
          ].map(([Icon,label,badge],i) => (
            <button key={String(label)}
              className={`rail-item ${i===0?"active":""}`}
              title={String(label)}
              onClick={() => setSidebarOpen(true)}>
              <span className="rail-icon"><Icon size={18}/></span>
              {sidebarOpen && <span className="rail-label">{String(label)}</span>}
              {badge && sidebarOpen && <em>{String(badge)}</em>}
            </button>
          ))}
        </nav>

        {sidebarOpen && (
          <div className="rail-expanded">
            <div className="nav-section-label">INTELLIGENCE</div>
            <button className="rail-item detail" onClick={() => setAiOpen(v=>!v)}>
              <span className="rail-icon"><Bot size={17}/></span><span className="rail-label">AI Copilot</span><em>BETA</em>
            </button>
            <button className="rail-item detail" onClick={optimizePreview}>
              <span className="rail-icon"><Wand2 size={17}/></span><span className="rail-label">Auto Optimize</span>
            </button>
            <button className="rail-item detail" onClick={() => setShowNetwork(v=>!v)}>
              <span className="rail-icon"><Network size={17}/></span><span className="rail-label">Dependency Network</span>
            </button>
            <div className="side-intel">
              <div className="side-intel-title"><Sparkles size={13}/> SYSTEM PULSE <span className="live-dot"/></div>
              <div className="signal"><span/><b>{criticalCount}</b><small>critical nodes</small></div>
              <div className="signal"><span/><b>{delayed}</b><small>at-risk nodes</small></div>
              <div className="signal"><span/><b>{dependencies.length}</b><small>active links</small></div>
            </div>
          </div>
        )}

        <div className="sidebar-bottom">
          <button className="mini-nav rail-toggle" onClick={() => setSidebarOpen(v=>!v)} title={sidebarOpen ? "Collapse navigation" : "Expand navigation"}>
            <PanelLeft size={17}/>
            {sidebarOpen && <span>Collapse rail</span>}
          </button>
          {sidebarOpen && <div className="secure-state"><ShieldCheck size={14}/><span>Server-authenticated</span><i/></div>}
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button className="topbar-rail-button" onClick={() => setSidebarOpen(v=>!v)} title={sidebarOpen ? "Collapse navigation" : "Open navigation"}>
              <Menu size={18}/>
            </button>
            <div className="brand-crumb">
              <span>PRMS</span><ChevronRight size={12}/><span>Projects</span><ChevronRight size={12}/><b>Ultra Gantt</b>
            </div>
          </div>

          <div className="top-command">
            <div className="command-context">
              <span className="context-pulse"/><strong>LIVE CONTROL</strong><small>EID {eid}</small>
            </div>
            <div className="top-search">
              <Search size={14}/>
              <input placeholder="Search anything…" value={query} onChange={e=>setQuery(e.target.value)}/>
              <kbd>⌘ K</kbd>
            </div>
          </div>

          <div className="top-right">
            <button className="top-icon top-panel-trigger" onClick={() => setHeaderPanel(headerPanel==="search"?null:"search")} title="Command center"><Command size={16}/></button>
            <button className="top-icon top-panel-trigger" onClick={() => setHeaderPanel(headerPanel==="notifications"?null:"notifications")} title="Notifications"><Bell size={16}/><i/></button>
            <button className="avatar" title="Account">SD</button>
            <button className="top-icon" onClick={logout} title="Sign out"><X size={16}/></button>
          </div>

          {headerPanel && (
            <div className="header-popover">
              {headerPanel === "search" ? (
                <>
                  <div className="popover-title"><Command size={15}/> COMMAND CENTRE</div>
                  <button onClick={()=>setFocusMode(v=>!v)}><Maximize2 size={14}/> Toggle focus mode <kbd>F</kbd></button>
                  <button onClick={()=>setShowNetwork(v=>!v)}><Network size={14}/> Dependency network</button>
                  <button onClick={optimizePreview}><Wand2 size={14}/> Run optimization</button>
                </>
              ) : (
                <>
                  <div className="popover-title"><Bell size={15}/> ACTIVITY PULSE</div>
                  <div className="notification-item"><span className="notif-dot success"/>Schedule engine synchronized <small>now</small></div>
                  <div className="notification-item"><span className="notif-dot"/> {dependencies.length} active dependency links <small>live</small></div>
                  <div className="notification-item"><span className="notif-dot warn"/> {delayed} at-risk nodes detected <small>live</small></div>
                </>
              )}
            </div>
          )}
        </header>

        <main className="content">
          <section className="hero ultra-hero">
            <div className="hero-title">
              <div className="eyebrow"><span>PRMS ULTRA GANTT</span><i>●</i><span>LIVE PROJECT CONTROL</span></div>
              <h1>Beyond <span>Scheduling.</span> Into Intelligence.</h1>
              <p>One living execution map for Events, Actions, dependencies, resources, risk and decisions — designed to react before the project does.</p>
            </div>
            <div className="hero-actions">
              <label className="eid-field"><span>EID</span><input value={eidInput} onChange={e=>setEidInput(e.target.value.replace(/\D/g,""))} onKeyDown={e=>e.key==="Enter"&&chooseEid()}/><button onClick={chooseEid}><ArrowRight size={15}/></button></label>
              <button className="primary-glow" onClick={()=>router.refresh()} disabled={loading}><RefreshCw size={15} className={loading?"spin":""}/> Sync PRMS</button>
            </div>
          </section>

          <section className="metrics ultra-metrics">
            <div className="metric metric-health"><div className="metric-icon"><Activity size={16}/></div><div><small>PROJECT HEALTH</small><strong>{health}%</strong><span>Excellent · live</span></div><div className="metric-ring" style={{"--pct":`${health}%`} as React.CSSProperties}/></div>
            <div className="metric"><div className="metric-icon"><Gauge size={16}/></div><div><small>ON-TIME PROBABILITY</small><strong>{clamp(92-riskScore)}%</strong><span>Schedule confidence</span></div><Sparkline/></div>
            <div className="metric"><div className="metric-icon risk-icon"><AlertTriangle size={16}/></div><div><small>AI RISK SCORE</small><strong>{riskScore}</strong><span>{riskScore < 20 ? "Low risk" : "Watch closely"}</span></div><div className="risk-shield"><ShieldCheck size={18}/></div></div>
            <div className="metric"><div className="metric-icon"><Zap size={16}/></div><div><small>AUTOMATIONS</small><strong>{autoPilot ? 8 : 4}</strong><span>{autoPilot ? "Autopilot active" : "Ready to activate"}</span></div><button className={`toggle ${autoPilot?"on":""}`} onClick={()=>setAutoPilot(v=>!v)}><i/></button></div>
            <div className="metric collaborators"><div className="avatar-stack"><i>JD</i><i>AK</i><i>MK</i><i>+</i></div><div><small>COLLABORATORS</small><strong>28</strong><span><Radio size={10}/> online now</span></div></div>
          </section>

          {error && <div className="error-banner"><CircleDot size={15}/><span>{error}</span><button onClick={()=>setError("")}><X size={14}/></button></div>}

          <div className="main-stage">
            <section className="gantt-card ultra-gantt">
              <div className="gantt-head">
                <div className="head-left">
                  <div className="command-icon"><Command size={17}/></div>
                  <div><strong>Execution Network</strong><small>{tasks.length} nodes · {dependencies.length} links · {criticalCount} critical · EID {eid}</small></div>
                </div>
                <div className="head-tools">
                  <div className="search"><Search size={14}/><input placeholder="Find node…" value={query} onChange={e=>setQuery(e.target.value)}/><kbd>⌘ K</kbd></div>
                  <button className="tool-btn" onClick={()=>setFocusMode(v=>!v)} title="Focus mode"><Maximize2 size={15}/></button>
                  <button className="tool-btn" onClick={()=>setInspectorOpen(v=>!v)} title="Inspector"><Settings2 size={15}/></button>
                </div>
              </div>

              <div className="gantt-commandbar">
                <div className="view-tabs">
                  <button className={!showNetwork?"active":""} onClick={()=>setShowNetwork(false)}><BarChart3 size={13}/> Gantt</button>
                  <button className={showNetwork?"active":""} onClick={()=>setShowNetwork(true)}><Network size={13}/> Network</button>
                  <button><CalendarDays size={13}/> Calendar</button>
                  <button><Boxes size={13}/> Workload</button>
                </div>
                <div className="command-actions">
                  <button onClick={optimizePreview}><Wand2 size={13}/> AI Optimize</button>
                  <button className={autoPilot?"command-active":""} onClick={()=>setAutoPilot(v=>!v)}><Rocket size={13}/> AutoPilot</button>
                  <button><MoreHorizontal size={15}/></button>
                </div>
              </div>

              <div className="timeline-tools">
                <div className="legend">
                  <span><i className="event-dot"/> Event</span><span><i className="action-dot"/> Action</span>
                  <span><i className="actual-line"/> Actual</span><span><i className="critical-line"/> Critical</span>
                  <span><Link2 size={12}/> <b>{dependencyType === "FinishToStart" ? "FS" : dependencyType === "StartToStart" ? "SS" : dependencyType === "FinishToFinish" ? "FF" : "SF"}</b></span>
                </div>
                <div className="dependency-types"><span>LINK</span>
                  {([["FinishToStart","FS"],["StartToStart","SS"],["FinishToFinish","FF"],["StartToFinish","SF"]] as const).map(([value,label]) =>
                    <button key={value} onClick={()=>setDependencyType(value)} className={dependencyType===value?"active":""}>{label}</button>
                  )}
                </div>
                <div className="zoom">
                  <button onClick={()=>setZoom("day")} className={zoom==="day"?"active":""}>D</button>
                  <button onClick={()=>setZoom("week")} className={zoom==="week"?"active":""}>W</button>
                  <button onClick={()=>setZoom("month")} className={zoom==="month"?"active":""}>M</button>
                  <button onClick={()=>setZoom("month")}><Eye size={12}/> Fit</button>
                </div>
              </div>

              {loading ? <UltraLoading/> : !tasks.length ? (
                <div className="empty-state"><Sparkles size={30}/><strong>No hierarchy nodes</strong><span>Enter a valid EID and synchronize the PRMS hierarchy.</span></div>
              ) : showNetwork ? (
                <NetworkPreview tasks={visibleTasks} dependencies={dependencies} critical={critical}/>
              ) : (
                <div className="gantt-viewport">
                  <div className="gantt-grid" style={{width: timelineWidth + 300}}>
                    <div className="gantt-header-row">
                      <div className="task-header">WORKSTREAM <span>STATUS</span></div>
                      <div className="date-header" style={{width:timelineWidth}}>
                        {Array.from({length:range.days},(_,i)=>{
                          const d=new Date(range.start); d.setDate(d.getDate()+i);
                          const today=d.toDateString()===new Date().toDateString();
                          return <div key={i} className={`date-cell ${today?"today":""}`} style={{width:DAY}}>
                            <small>{zoom!=="month"||d.getDate()===1?d.toLocaleDateString(undefined,{month:"short"}):""}</small><b>{d.getDate()}</b>
                          </div>;
                        })}
                      </div>
                    </div>
                    <div className="gantt-body">
                      <div className="today-line" style={{left:300+todayX}}><span>TODAY</span></div>
                      {visibleTasks.map((task,index)=>{
                        const left=xFor(task.expectedStart), width=Math.max(12,xFor(task.expectedEnd)-left);
                        const actualLeft=task.actualStart?xFor(task.actualStart):0;
                        const actualWidth=task.actualStart&&task.actualEnd?Math.max(8,xFor(task.actualEnd)-actualLeft):0;
                        const isCritical=critical.has(task.id), isSelected=selectedId===task.id;
                        const parent=task.parentId&&tasks.find(t=>t.id===task.parentId);
                        return <div className={`gantt-row ${isSelected?"selected":""} ${isCritical?"is-critical":""} ${orbitRelated && !orbitRelated.has(task.id)?"orbit-dim":""} ${orbitRelated?.has(task.id)&&task.id!==selectedId?"orbit-linked":""}`} data-task-id={task.id} key={task.id} style={{animationDelay:`${index*28}ms`}}>
                          <button className="task-cell" onClick={()=>setSelectedId(task.id)}>
                            <span className={`node-icon ${task.isEvent ? "event" : "action"}`}>{task.isEvent?"E":"A"}</span>
                            <div><strong title={task.name}>{task.name}</strong><small>{task.id}{parent?` · ${parent.id}`:""} · {task.effectiveStatus.toUpperCase()}</small></div>
                            {isCritical&&<span className="critical-badge"><Crosshair size={10}/></span>}
                            <ChevronRight size={13} className="task-chevron"/>
                          </button>
                          <div className="track" style={{width:timelineWidth}}>
                            {Array.from({length:range.days},(_,i)=><i key={i} style={{left:i*DAY}} className="grid-line"/>)}
                            {actualWidth>0&&
                              <div className={`actual-bar ${isSelected?"selected":""}`}
                                   style={{left:actualLeft,width:actualWidth}}
                                   onClick={e=>{e.stopPropagation();setSelectedId(task.id)}}
                                   role="button"
                                   tabIndex={0}>
                                <i className="resize-handle actual-left"
                                   onPointerDown={e=>beginResize(task,"actual","start",e)}/>
                                <i className="resize-handle actual-right"
                                   onPointerDown={e=>beginResize(task,"actual","end",e)}/>
                              </div>}
                            <div className={`gantt-bar ${task.isEvent?"event":"action"} ${!task.actualStart ? "planned" : ""} status-${task.effectiveStatus.toLowerCase()} ${isCritical?"critical":""} ${isSelected?"selected":""}`}
                                 style={{left,width}}
                                 onClick={()=>setSelectedId(task.id)}
                                 role="button"
                                 tabIndex={0}>
                              <span className="bar-progress" style={{width:`${clamp(task.progress)}%`}}/>
                              <span className="bar-shine"/>
                              {width>100&&<b>{task.name}</b>}
                              <i className="resize-handle left"
                                 onPointerDown={e=>beginResize(task,"expected","start",e)}/>
                              <i className="resize-handle right"
                                 onPointerDown={e=>beginResize(task,"expected","end",e)}/>
                              <button type="button"
                                      className="link-port start"
                                      onPointerDown={e=>beginLink(task,"start",e)}
                                      aria-label="Drag dependency from task start">
                                <Link2 size={9}/>
                              </button>
                              <button type="button"
                                      className="link-port end"
                                      onPointerDown={e=>beginLink(task,"end",e)}
                                      aria-label="Drag dependency from task finish">
                                <Link2 size={9}/>
                              </button>
                            </div>
                          </div>
                        </div>;
                      })}
                      {linkDrag && (
                        <svg
                          className="dependency-drag-overlay"
                          style={{left:300, width:timelineWidth, height:visibleTasks.length*ROW}}
                          width={timelineWidth}
                          height={visibleTasks.length*ROW}
                        >
                          <line
                            x1={xFor(linkDrag.side === "start"
                              ? (tasks.find(t => t.id === linkDrag.taskId)?.expectedStart ?? new Date().toISOString())
                              : (tasks.find(t => t.id === linkDrag.taskId)?.expectedEnd ?? new Date().toISOString()))}
                            y1={visibleTasks.findIndex(t => t.id === linkDrag.taskId) * ROW + ROW / 2}
                            x2={(() => {
                              const body = document.querySelector(".gantt-body") as HTMLElement | null;
                              return body ? linkDrag.x - body.getBoundingClientRect().left - 300 : linkDrag.x;
                            })()}
                            y2={(() => {
                              const body = document.querySelector(".gantt-body") as HTMLElement | null;
                              return body ? linkDrag.y - body.getBoundingClientRect().top : linkDrag.y;
                            })()}
                          />
                        </svg>
                      )}
                      <div className="dependency-overlay" style={{left:300,width:timelineWidth,height:visibleTasks.length*ROW}}>
                        <svg width={timelineWidth} height={visibleTasks.length*ROW} viewBox={`0 0 ${timelineWidth} ${visibleTasks.length*ROW}`}>
                          <defs>
                            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10z"/></marker>
                            <marker id="arrowCrit" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10z"/></marker>
                          </defs>
                          {dependencies.filter(d=>d.isActive).map(d=>{
                            const a=visibleTasks.find(t=>t.id===d.predecessorTaskId), b=visibleTasks.find(t=>t.id===d.successorTaskId);
                            if(!a||!b)return null;
                            const y1=visibleTasks.indexOf(a)*ROW+ROW/2,y2=visibleTasks.indexOf(b)*ROW+ROW/2;
                            const startSide=(d.dependencyType==="StartToStart"||d.dependencyType==="StartToFinish")?"start":"end";
                            const endSide=(d.dependencyType==="StartToFinish"||d.dependencyType==="FinishToFinish")?"end":"start";
                            const x1=xFor(startSide==="start"?a.expectedStart:a.expectedEnd),x2=xFor(endSide==="start"?b.expectedStart:b.expectedEnd);
                            const bend=Math.max(18,Math.min(120,Math.abs(x2-x1)/3));
                            const crit=critical.has(a.id)&&critical.has(b.id);
                            return <g key={d.id}><path className={crit?"dep critical":"dep"} d={`M${x1},${y1} C${x1+bend},${y1} ${x2-bend},${y2} ${x2},${y2}`} markerEnd={crit?"url(#arrowCrit)":"url(#arrow)"}/><g className="dep-badge"><rect x={(x1+x2)/2-13} y={(y1+y2)/2-8} width="26" height="16" rx="8"/><text x={(x1+x2)/2} y={(y1+y2)/2+3} textAnchor="middle">{d.dependencyType==="StartToFinish"?"SF":d.dependencyType==="FinishToStart"?"FS":d.dependencyType==="StartToStart"?"SS":"FF"}</text></g></g>;
                          })}
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="gantt-footer">
                <span><span className="pulse-dot"/> Engine synchronized · cycle {pulse}</span>
                <span>Drag edges to reschedule · link nodes to create {dependencyType === "FinishToStart" ? "FS" : dependencyType === "StartToStart" ? "SS" : dependencyType === "FinishToFinish" ? "FF" : "SF"} dependencies</span>
              </div>
            </section>

            {inspectorOpen && (
              <aside className="intelligence-rail">
                {aiOpen && <div className="ai-card">
                  <div className="ai-orb"><Bot size={25}/><i/></div>
                  <div className="ai-title"><span>AI COPILOT</span><em>BETA</em></div>
                  <h3>{tasks.length ? "I found opportunities in this schedule." : "Ready to analyze your project."}</h3>
                  <p>{tasks.length ? `${Math.max(1, criticalCount)} critical path signals and ${delayed} risk signals are currently visible.` : "Connect a project to activate planning intelligence."}</p>
                  <button onClick={optimizePreview}><Wand2 size={13}/> Run optimization preview <ArrowRight size={13}/></button>
                </div>}

                <div className="rail-card health-card">
                  <div className="rail-head"><span>PROJECT OVERVIEW</span><MoreHorizontal size={14}/></div>
                  <div className="donut" style={{"--pct":`${progress}%`} as React.CSSProperties}><strong>{tasks.length}</strong><small>nodes</small></div>
                  <div className="mini-legend"><span><i className="dot done"/>Completed <b>{completed}</b></span><span><i className="dot active-dot"/>Active <b>{tasks.length-completed-delayed}</b></span><span><i className="dot risk-dot"/>At risk <b>{delayed}</b></span></div>
                </div>

                <div className="rail-card">
                  <div className="rail-head"><span>CRITICAL PATH</span><Crosshair size={14}/></div>
                  <div className="critical-stat"><strong>{criticalCount}</strong><span>nodes</span><b>{Math.max(1,criticalCount*3)}d</b><small>estimated pressure</small></div>
                  <Sparkline large/>
                </div>

                <div className="rail-card">
                  <div className="rail-head"><span>RESOURCE UTILIZATION</span><Users size={14}/></div>
                  <div className="resource-score"><strong>76%</strong><span>balanced</span></div>
                  <div className="resource-bars">{[54,72,86,61,79,48,68].map((v,i)=><i key={i} style={{height:`${v}%`}}/>)}</div>
                  <small className="rail-muted">Design · Dev · QA · Ops · PM</small>
                </div>

                <div className="rail-card risk-panel">
                  <div className="rail-head"><span>RISK RADAR</span><AlertTriangle size={14}/></div>
                  <div className="risk-row"><span>Schedule</span><b>{riskScore<20?"LOW":"WATCH"}</b></div>
                  <div className="risk-row"><span>Dependencies</span><b>{dependencies.length>5?"WATCH":"STABLE"}</b></div>
                  <div className="risk-row"><span>Execution</span><b>{delayed?"WATCH":"STABLE"}</b></div>
                </div>
              </aside>
            )}
          </div>

          <section className="ultra-deck">
            <div className="deck-card scenario-card">
              <div className="deck-head"><span><GitBranch size={14}/> SCENARIO SIMULATION</span><button onClick={()=>setScenario("live")}><RotateCcw size={13}/></button></div>
              <div className="scenario-tabs">
                {(["live","optimized","recovery"] as const).map(s=><button key={s} className={scenario===s?"active":""} onClick={()=>setScenario(s)}>{s==="live"?"Live":s==="optimized"?"AI Optimized":"Recovery"}</button>)}
              </div>
              <div className="scenario-values"><div><small>FINISH DATE</small><strong>{scenario==="optimized"?"−2d":scenario==="recovery"?"−1d":"Baseline"}</strong></div><div><small>CONFIDENCE</small><strong>{scenario==="optimized"?"96%":scenario==="recovery"?"91%":"87%"}</strong></div><div><small>IMPACT</small><strong>{scenarioDelta===0?"—":`${scenarioDelta}d`}</strong></div></div>
              <button className="deck-action" onClick={optimizePreview}><Play size={12}/> Compare scenarios <ArrowRight size={12}/></button>
            </div>

            <div className="deck-card heat-card">
              <div className="deck-head"><span><Activity size={14}/> WORKLOAD HEATMAP</span><span className="deck-muted">THIS WEEK</span></div>
              <div className="heat-grid">{Array.from({length:35},(_,i)=><i key={i} className={i%7===0||i%11===0?"hot":i%5===0?"warm":""}/>)}</div>
              <div className="heat-labels"><span>LOW</span><span>CAPACITY</span><span>HIGH</span></div>
            </div>

            <div className="deck-card automation-card">
              <div className="deck-head"><span><Wand2 size={14}/> SMART AUTOMATIONS</span><b>{autoPilot?"8 ACTIVE":"4 READY"}</b></div>
              {["Auto schedule optimization","Risk prediction","Resource leveling","Progress intelligence"].map((x,i)=><button key={x} className="automation-row" onClick={()=>setAutoPilot(true)}><span><i>{i+1}</i>{x}</span><em>{autoPilot?"ACTIVE":"READY"}</em></button>)}
            </div>

            <div className="deck-card activity-card">
              <div className="deck-head"><span><Radio size={14}/> REAL-TIME ACTIVITY</span><span className="live-label">LIVE</span></div>
              <div className="activity-row"><i>AI</i><span>Dependency risk scan completed</span><small>now</small></div>
              <div className="activity-row"><i>PM</i><span>Schedule baseline refreshed</span><small>4m</small></div>
              <div className="activity-row"><i>JD</i><span>Action progress updated</span><small>8m</small></div>
            </div>

            <div className="deck-card command-deck">
              <div className="deck-head"><span><BrainCircuit size={14}/> PROJECT COMMAND</span></div>
              <div className="command-stat"><strong>{progress}%</strong><span>execution</span></div>
              <div className="command-line"><i style={{width:`${progress}%`}}/></div>
              <button className="deck-action" onClick={()=>setAiOpen(true)}><Bot size={12}/> Ask PRMS AI <ArrowRight size={12}/></button>
            </div>
          </section>
        </main>

        <div className={`command-dock ${footerOpen ? "open" : ""}`}>
          <div className="dock-palette">
            <button className="dock-main" onClick={()=>setFooterOpen(v=>!v)} title="Open command dock">
              {footerOpen ? <X size={17}/> : <Command size={17}/>}
            </button>
            {footerOpen && (
              <div className="dock-actions">
                <button onClick={()=>setZoom("day")} title="Day view"><Clock3 size={15}/><span>Day</span></button>
                <button onClick={()=>setZoom("week")} title="Week view"><CalendarDays size={15}/><span>Week</span></button>
                <button onClick={()=>setZoom("month")} title="Month view"><Target size={15}/><span>Month</span></button>
                <button onClick={()=>setShowNetwork(v=>!v)} title="Network"><Network size={15}/><span>Network</span></button>
                <button className={orbitLens?"dock-active":""} onClick={()=>setOrbitLens(v=>!v)} title="Orbit lens"><CircleDot size={15}/><span>Orbit</span></button>
                <button onClick={optimizePreview} title="Optimize"><Wand2 size={15}/><span>Optimize</span></button>
                <button onClick={()=>setInspectorOpen(v=>!v)} title="Inspector"><Settings2 size={15}/><span>Inspector</span></button>
              </div>
            )}
          </div>
          {!footerOpen && <span className="dock-hint">COMMAND DOCK</span>}
        </div>
      </section>

      {selected && (
        <aside className="node-drawer">
          <div className="drawer-head"><div><small>NODE INSPECTOR</small><strong>{selected.id}</strong></div><button onClick={()=>setSelectedId(null)}><X size={15}/></button></div>
          <div className="drawer-hero"><div className={`big-node ${selected.isEvent ? "event" : "action"}`}>{selected.isEvent?"E":"A"}</div><div><span className="status-pill"><i/> {selected.effectiveStatus}</span><h2>{selected.name}</h2><small>{(selected.isEvent ? "EVENT" : "ACTION")} · {selected.id}</small></div></div>
          <div className="drawer-progress"><div><span>DELIVERY</span><b>{clamp(selected.progress)}%</b></div><div className="progress-track"><i style={{width:`${clamp(selected.progress)}%`}}/></div></div>
          <div className="drawer-dates"><div><CalendarDays size={14}/><span>Expected start</span><b>{fmtDate(selected.expectedStart)}</b></div><div><Clock3 size={14}/><span>Expected finish</span><b>{fmtDate(selected.expectedEnd)}</b></div><div><Timer size={14}/><span>Duration</span><b>{daysBetween(selected.expectedStart,selected.expectedEnd)} days</b></div></div>
          <div className="drawer-intel"><div><Sparkles size={14}/><b>Schedule intelligence</b></div><p>{critical.has(selected.id) ? "Critical path node. A slip here can propagate through dependent work." : "Float available. Protect this node's successors to preserve schedule confidence."}</p><div><span>SLACK</span><b>{criticalResult.slackDays[selected.id] ?? 0}d</b></div></div>
          <div className="drawer-actions"><button onClick={()=>setFeaturePanel("chat")}><MessageCircle size={14}/> Chat</button><button onClick={()=>setFeaturePanel("members")}><Users size={14}/> Members</button><button><FileText size={14}/> Files</button><button><CalendarDays size={14}/> Meeting</button></div>
        </aside>
      )}

      {featurePanel === "chat" && selected && (
        <div className="feature-overlay" onMouseDown={()=>setFeaturePanel(null)}>
          <div onMouseDown={e=>e.stopPropagation()}>
            <ChatDialog task={selected} onClose={()=>setFeaturePanel(null)} />
          </div>
        </div>
      )}

      {featurePanel === "members" && selected && (
        <div className="feature-overlay" onMouseDown={()=>setFeaturePanel(null)}>
          <div onMouseDown={e=>e.stopPropagation()}>
            <MemberResourcePanel eid={selected.isEvent ? selected.entityId : Number(String(selected.parentId || "E").replace(/^E/, "")) || eid} onClose={()=>setFeaturePanel(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

function Sparkline({large=false}:{large?:boolean}) {
  return <svg className={`sparkline ${large?"large":""}`} viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="0,24 12,20 23,23 35,14 47,18 58,10 69,13 80,7 91,11 100,4" fill="none" stroke="currentColor" strokeWidth="2"/>
  </svg>;
}
function UltraLoading() {
  return <div className="ultra-loading"><div className="loading-orbit"><div/><span>SYNCING PRMS</span></div><div className="skeletons">{Array.from({length:8},(_,i)=><div key={i} className="skeleton-row" style={{animationDelay:`${i*70}ms`}}><i/><b/><em/></div>)}</div></div>;
}
function NetworkPreview({tasks,dependencies,critical}:{tasks:GanttTask[];dependencies:GanttDependency[];critical:Set<string>}) {
  return <div className="network-preview">
    <div className="network-copy"><div className="network-icon"><Network size={22}/></div><div><strong>Dependency Intelligence Network</strong><span>Relationships are treated as a living graph, not static lines.</span></div></div>
    <div className="network-map">
      {tasks.slice(0,18).map((t,i)=><div key={t.id} className={`network-node ${critical.has(t.id)?"critical":""}`} style={{left:`${10+(i%6)*15}%`,top:`${20+Math.floor(i/6)*25}%`}}><span>{t.isEvent?"E":"A"}</span><b>{t.name.slice(0,18)}</b></div>)}
      {dependencies.slice(0,20).map((d,i)=><div key={d.id} className="network-edge" style={{left:`${10+(i%6)*15}%`,top:`${28+Math.floor(i/6)*25}%`,transform:`rotate(${(i%2?12:-12)}deg)`,width:"12%"}}/>)}
      <div className="network-core"><BrainCircuit size={24}/><span>PRMS AI</span></div>
    </div>
  </div>;
}
