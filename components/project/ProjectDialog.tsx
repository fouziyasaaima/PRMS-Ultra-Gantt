"use client";

import { X } from "lucide-react";
import { GanttTask } from "@/types/prms";

export function ProjectDialog({ task, onClose }: { task: GanttTask; onClose: () => void }) {
  return <div className="overlay" onMouseDown={onClose}>
    <div className="dialog" onMouseDown={e => e.stopPropagation()}>
      <div className="dialog-header"><h3>Edit Event / Project</h3><button className="icon-btn" onClick={onClose}><X size={16}/></button></div>
      <div className="dialog-body">
        <div className="field"><label>Event ID</label><input value={task.id} readOnly /></div>
        <div className="field"><label>Name</label><input defaultValue={task.name} /></div>
        <div className="field"><label>Expected Start</label><input type="date" defaultValue={task.expectedStart.slice(0,10)} /></div>
        <div className="field"><label>Expected End</label><input type="date" defaultValue={task.expectedEnd.slice(0,10)} /></div>
        <p style={{fontSize:12,color:"#6b7788"}}>Connect this dialog to the existing PRMS Event Edit endpoint when you wire the production edit workflow.</p>
      </div>
      <div className="dialog-footer"><button className="icon-btn" onClick={onClose}>Cancel</button><button className="primary" onClick={onClose}>Save</button></div>
    </div>
  </div>;
}