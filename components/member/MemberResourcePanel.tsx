"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, BriefcaseBusiness, Check, Edit3, Mail, Plus, RefreshCw, Save, Shield, Trash2, UserRound, Users, X, Zap } from "lucide-react";

type Member = {
  ID_MemberResource?: number;
  ID_Memberresource?: number;
  E_ID?: number;
  Id_Member?: number;
  ID_Role?: number;
  Member_Name?: string;
  Initial_Member?: string;
  Role_Name?: string;
  Primary_Emailid?: string;
  Member_Participation?: string;
  AssignedDate?: string;
  AssignedBy?: number;
  IsActive?: boolean;
  ApplyToChildren?: boolean;
  Member_Show_Report?: boolean;
};

type User = { Id_Member?: number; Member_Name?: string; Primary_Emailid?: string; Initial_Member?: string };
const idOf=(m:Member)=>Number(m.ID_MemberResource??m.ID_Memberresource??0);

export function MemberResourcePanel({eid,onClose}:{eid:number;onClose:()=>void}) {
  const [members,setMembers]=useState<Member[]>([]),[users,setUsers]=useState<User[]>([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[query,setQuery]=useState(""),[editing,setEditing]=useState<Member|null>(null),[creating,setCreating]=useState(false);

  async function load(){
    setLoading(true);setError("");
    try{
      const [mr,lu]=await Promise.all([
        fetch(`/api/prms/member-resource?eventId=${eid}`,{credentials:"same-origin",cache:"no-store"}),
        fetch(`/api/prms/member-resource/users`,{credentials:"same-origin",cache:"no-store"})
      ]);
      if(!mr.ok) throw new Error(`Member Resource API returned ${mr.status}.`);
      const data=await mr.json(); setMembers(Array.isArray(data)?data:data?.items??data?.data??[]);
      if(lu.ok){const u=await lu.json();setUsers(Array.isArray(u)?u:[])}
    }catch(e){setError(e instanceof Error?e.message:"Unable to load resources.")}finally{setLoading(false)}
  }
  useEffect(()=>{void load()},[eid]);
  const filtered=useMemo(()=>members.filter(m=>`${m.Member_Name??""} ${m.Role_Name??""} ${m.Primary_Emailid??""}`.toLowerCase().includes(query.toLowerCase())),[members,query]);
  const active=members.filter(x=>x.IsActive!==false).length;
  const delayedSignal=Math.min(100,Math.round((active/Math.max(1,members.length))*100));

  function newResource(){setCreating(true);setEditing({E_ID:eid,IsActive:true,ApplyToChildren:true,Member_Show_Report:true,AssignedDate:new Date().toISOString()});}
  function editResource(m:Member){setCreating(false);setEditing({...m});}
  function set<K extends keyof Member>(key:K,value:Member[K]){setEditing(x=>x?{...x,[key]:value}:x)}

  async function save(){
    if(!editing?.Id_Member && !editing?.Id_MemberResource && !editing?.ID_MemberResource) {
      if(!editing?.Id_Member) {setError("Select a member before saving.");return;}
    }
    if(!editing?.ID_Role){setError("Enter a role ID before saving.");return;}
    setSaving(true);setError("");
    try{
      const payload={...editing,E_ID:eid};
      const r=await fetch("/api/prms/member-resource",{method:creating?"POST":"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      if(!r.ok) throw new Error(`Save failed (${r.status}).`);
      setEditing(null);setCreating(false);await load();
    }catch(e){setError(e instanceof Error?e.message:"Unable to save resource.")}finally{setSaving(false)}
  }
  async function remove(resourceId:number){if(!resourceId||!confirm("Remove this resource from the Event?"))return;try{const r=await fetch(`/api/prms/member-resource?resourceId=${resourceId}`,{method:"DELETE",credentials:"same-origin",headers:{"X-CSRF-Token":document.cookie.split("; ").find(v=>v.startsWith("prms_csrf="))?.split("=").slice(1).join("=")||""}});if(!r.ok)throw new Error(`Delete failed (${r.status}).`);await load()}catch(e){setError(e instanceof Error?e.message:"Unable to delete resource.")}}

  return <div className="feature-sheet resource-sheet beyond-sheet">
    <div className="feature-header"><div className="feature-title"><div className="feature-icon resource"><Users size={20}/></div><div><small>RESOURCE ORBIT</small><h2>People who move this work</h2><span>Event E{eid} · {members.length} resources · {active} active</span></div></div><button className="feature-close" onClick={onClose}><X size={18}/></button></div>
    <div className="resource-command-row"><div className="feature-search"><UserRound size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a member, role or email…"/></div><button className="feature-action" onClick={()=>void load()}><RefreshCw size={14}/> Refresh</button><button className="feature-action primary" onClick={newResource}><Plus size={14}/> Add to orbit</button></div>
    <div className="resource-constellation"><div className="resource-core"><span>E{eid}</span><small>WORK</small></div><div className="resource-ring ring-a"/><div className="resource-ring ring-b"/>{filtered.slice(0,8).map((m,i)=><div key={idOf(m)||i} className="resource-orbit-node" style={{"--orbit-angle":`${i*(360/Math.max(1,Math.min(8,filtered.length)))}deg` } as React.CSSProperties}><span>{m.Initial_Member||m.Member_Name?.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()||"?"}</span><b>{m.Member_Name||"Member"}</b></div>)}</div>
    <div className="resource-intelligence-strip"><div><Activity size={14}/><span><b>Capacity signal</b><strong>{delayedSignal}% connected</strong></span></div><div><Zap size={14}/><span><b>Child propagation</b><strong>{members.filter(x=>x.ApplyToChildren).length} enabled</strong></span></div><div><BriefcaseBusiness size={14}/><span><b>Reporting</b><strong>{members.filter(x=>x.Member_Show_Report).length} visible</strong></span></div></div>
    {editing && <div className="resource-editor"><div className="editor-head"><div><small>{creating?"NEW RESOURCE":"EDIT RESOURCE"}</small><strong>{creating?"Bring someone into orbit":"Tune resource influence"}</strong></div><button onClick={()=>setEditing(null)}><X size={15}/></button></div><div className="editor-grid"><label>Member<select value={editing.Id_Member??0} onChange={e=>set("Id_Member",Number(e.target.value))}><option value={0}>Select member</option>{users.map(u=><option key={u.Id_Member} value={u.Id_Member}>{u.Member_Name||u.Primary_Emailid||u.Id_Member}</option>)}</select></label><label>Role ID<input type="number" value={editing.ID_Role??0} onChange={e=>set("ID_Role",Number(e.target.value))}/></label><label className="wide">Participation<textarea value={editing.Member_Participation??""} onChange={e=>set("Member_Participation",e.target.value)} placeholder="Describe how this person participates…"/></label><label className="switch-field"><input type="checkbox" checked={editing.Member_Show_Report!==false} onChange={e=>set("Member_Show_Report",e.target.checked)}/><span>Show in reports</span></label><label className="switch-field"><input type="checkbox" checked={editing.ApplyToChildren!==false} onChange={e=>set("ApplyToChildren",e.target.checked)}/><span>Propagate to children</span></label><label className="switch-field"><input type="checkbox" checked={editing.IsActive!==false} onChange={e=>set("IsActive",e.target.checked)}/><span>Active</span></label></div><div className="editor-actions"><button className="feature-action" onClick={()=>setEditing(null)}>Cancel</button><button className="feature-action primary" disabled={saving} onClick={()=>void save()}>{saving?<RefreshCw className="spin" size={13}/>:<Save size={13}/>} {creating?"Create resource":"Save changes"}</button></div></div>}
    <div className="resource-list">{loading?<div className="feature-loading"><RefreshCw className="spin" size={20}/>Synchronizing resource orbit…</div>:error?<div className="feature-error"><strong>{error}</strong><button onClick={()=>void load()}>Retry</button></div>:filtered.length===0?<div className="feature-empty"><Users size={30}/><b>No resource nodes yet</b><span>Add a person and let them enter the orbit.</span></div>:filtered.map((m,i)=>{const id=idOf(m), initials=m.Initial_Member||(m.Member_Name||"?").split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();return <div className="resource-person resource-person-v2" key={id||`${m.Member_Name}-${i}`}><div className="resource-avatar">{initials}</div><div className="resource-person-main"><strong>{m.Member_Name||"Unnamed member"}</strong><div><span className="role-chip"><Shield size={11}/>{m.Role_Name||`Role #${m.ID_Role??"—"}`}</span>{m.IsActive===false?<span className="inactive-chip">INACTIVE</span>:<span className="active-chip"><i/>ACTIVE</span>}</div></div><div className="resource-meta"><span><Mail size={12}/>{m.Primary_Emailid||"—"}</span><small>{m.Member_Participation||"No participation note"}</small></div><div className="resource-flags"><span>{m.ApplyToChildren?<Check size={12}/>:"—"} Child</span><span>{m.Member_Show_Report?<Check size={12}/>:"—"} Report</span></div><button className="resource-edit" title="Edit resource" onClick={()=>editResource(m)}><Edit3 size={14}/></button><button className="resource-delete" title="Delete resource" onClick={()=>void remove(id)}><Trash2 size={14}/></button></div>})}</div>
  </div>;
}
