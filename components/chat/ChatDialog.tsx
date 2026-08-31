"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, MessageCircle, RefreshCw, Sparkles, X } from "lucide-react";
import { GanttTask } from "@/types/prms";

export function ChatDialog({ task, onClose }: { task: GanttTask; onClose: () => void }) {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function openSharedChat() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/chatshare/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ NoteId: task.entityId, IsEvent: task.isEvent, AgendaId: 0 })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ShareUrl) throw new Error(data?.message || `Chat share failed (${response.status}).`);
      setShareUrl(String(data.ShareUrl));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open Chat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void openSharedChat(); }, [task.id]);

  return (
    <div className="feature-sheet chat-sheet beyond-sheet">
      <div className="feature-header">
        <div className="feature-title">
          <div className="feature-icon chat"><MessageCircle size={20} /></div>
          <div>
            <small>PRMS SHARED CHAT</small>
            <h2>Conversation Orbit</h2>
            <span>{task.isEvent ? "Event" : "Action"} · {task.entityId} · {task.name}</span>
          </div>
        </div>
        <button className="feature-close" onClick={onClose}><X size={18} /></button>
      </div>

      <div className="chat-context-card">
        <div className={`chat-context-node ${task.isEvent ? "event" : "action"}`}>{task.isEvent ? "E" : "A"}</div>
        <div><b>{task.id}</b><span>{task.effectiveStatus} · {Math.round(task.progress)}% delivery</span></div>
        <div className="chat-ai-badge"><Sparkles size={12} /> PRMS context</div>
      </div>

      <div className="share-capsule">
        <div className="share-capsule-orbit"><i /><i /><i /><span><MessageCircle size={20} /></span></div>
        <div className="share-capsule-copy">
          <strong>Shared conversation surface</strong>
          <span>The existing PRMS shared-chat experience is embedded here. The Gantt stays alive underneath.</span>
        </div>
        {shareUrl && <a className="feature-action" href={shareUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> Open</a>}
      </div>

      <div className="chat-frame-shell">
        {loading && <div className="chat-frame-loading"><div className="frame-spinner"><Loader2 size={22}/></div><strong>Opening conversation…</strong><span>Creating the contextual share surface for {task.id}</span></div>}
        {error && !loading && <div className="feature-error"><strong>Chat could not be opened</strong><span>{error}</span><button onClick={() => void openSharedChat()}><RefreshCw size={13}/> Retry</button></div>}
        {shareUrl && !loading && !error && <iframe src={shareUrl} title={`PRMS Chat for ${task.id}`} className="chat-frame" allow="clipboard-read; clipboard-write; microphone" referrerPolicy="strict-origin-when-cross-origin" />}
      </div>

      <div className="chat-footnote">Context: {task.isEvent ? "Event" : "Action"} · NoteId {task.entityId} · IsEvent={String(task.isEvent)} · ShareUrl embedded</div>
    </div>
  );
}
