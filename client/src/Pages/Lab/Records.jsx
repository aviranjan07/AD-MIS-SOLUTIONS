import {useState,useRef,useEffect} from "react";
import {download,transact,check} from "./model";

export function Table({rows,name,actions=[],open}){
 const [sort,setSort]=useState(["",1]);
 const [page,turn]=useState(0);
 const [key,dir]=sort;
 const ordered=key?[...rows].sort((a,b)=>dir*String(a[key]).replaceAll(",","").localeCompare(String(b[key]).replaceAll(",",""),"en",{numeric:true})):rows;
 const last=Math.max(0,Math.ceil(rows.length/10)-1);
 const index=Math.min(page,last);
 if(!rows.length)return <p role="status">No {name} to display.</p>;
 return <>
   <div className="lab-tools"><b aria-live="polite">{name} / {rows.length}</b>
   <button onClick={()=>download(ordered,name)}>Export CSV ↓</button></div>
   <div className="lab-scroll" role="region" aria-label={name} tabIndex={0}>
   <table aria-label={name}><thead><tr>{!!actions.length&&<th>Actions</th>}
   {Object.keys(rows[0]).map(k=><th key={k} aria-sort={key===k?(dir===1?"ascending":"descending"):"none"}>
     <button onClick={()=>{setSort([k,key===k?-dir:1]);turn(0)}}>{k} {key===k?(dir===1?"↑":"↓"):"↕"}</button></th>)}</tr></thead>
   <tbody>{ordered.slice(index*10,index*10+10).map((r,i)=><tr key={r.ID||i}>
     {!!actions.length&&<td>{actions.filter(a=>!a.when||a.when(r)).map(a=><button key={a.name} aria-label={a.name+" "+r.ID} onClick={()=>open(a,r)}>{a.name}</button>)}</td>}
     {Object.entries(r).map(([k,v])=><td key={k}>{v}</td>)}</tr>)}</tbody></table></div>
   {last>0&&<div className="lab-tools"><button disabled={!index} onClick={()=>turn(index-1)}>Previous</button>{index+1} / {last+1}<button disabled={index===last} onClick={()=>turn(index+1)}>Next</button></div>}
 </>;
}
function Editor({action,row,save,close}){
 const dialog=useRef(null);
 const [error,warn]=useState("");
 const fields=typeof action.fields==="function"?action.fields(row):action.fields;
 useEffect(()=>{const d=dialog.current;d.showModal();return ()=>d.close()},[]);
 function submit(e){
   e.preventDefault();
   try{
     const values=Object.fromEntries(new FormData(e.currentTarget));
     for(const [k,type] of Object.entries(fields)){
       const v=values[k].trim();
       check(v||k==="Notes",k+" is required.");
       if(Array.isArray(type))check(type.includes(v),"Invalid "+k);
       if(type==="date")check(/^20\d\d-\d\d-\d\d$/.test(v)&&new Date(v).toISOString().startsWith(v),"Use a valid date in 2000–2099.");
       values[k]=v;
     }
     save(values);
   }catch(err){warn(err.message)}
 }
 return <dialog ref={dialog} aria-label={action.name} onCancel={close}><form onSubmit={submit} onInvalid={e=>warn(e.target.validationMessage)}>
   <small>Fictional records only / {row?.ID}</small><h3>{action.name}</h3>
   {Object.entries(fields).map(([k,type])=><label key={k}>{k}
   {Array.isArray(type)?<select name={k} defaultValue={row?.[k]}>{type.map(v=><option key={v}>{v}</option>)}</select>:
   <input name={k} required={k!=="Notes"} type={type==="date"?"date":"text"} inputMode={type==="money"?"decimal":undefined} maxLength={k==="Notes"?160:48} defaultValue={action.defaults?.(row)?.[k]??row?.[k]??""}/>}</label>)}
   <p role="alert">{error}</p><button className="accent">Save</button> <button type="button" onClick={close}>Cancel</button>
 </form></dialog>;
}
export function Report({stats,charts={}}){
 return <><dl className="lab-stats">{Object.entries(stats).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <div className="lab-charts">{Object.entries(charts).map(([name,values])=>{
 const max=Math.max(1,...Object.values(values));
 return <div key={name}><h3>{name}</h3>{Object.entries(values).map(([k,v])=><div key={k} className="lab-bar"><span>{k}</span><i style={{width:100*v/max+"%"}}/>{v.toLocaleString("en-IN")}</div>)}</div>;
 })}</div></>;
}

export default function Records({config:c,dirty}){
 const [state,set]=useState(c.seed);
 const [filters,filter]=useState({});
 const [editor,edit]=useState(null);
 const [message,notify]=useState("");
 const open=(action,row)=>edit({action,row});
 const all=state.rows.map(r=>c.view?c.view(r,state,filters):r);
 const base=all.filter(r=>Object.entries(filters).every(([k,v])=>{
   if(!v||c.special?.includes(k))return true;
   if(k==="Search")return Object.values(r).join(" ").toLowerCase().includes(v.toLowerCase());
   return r[k]===v;
 }));
 const rows=c.narrow?c.narrow(base,filters):base;
 const {stats,charts,tables={},note}=c.report(rows,state,filters,base);
 function save(values){
   const next=transact(state,editor.action,editor.row?.ID,values);
   set(next);dirty();notify(editor.action.name+" saved. Event "+next.history.length);edit(null);
 }
 return <>
   <div className="lab-tools">{Object.entries({Search:"search",...c.filters}).map(([k,type])=>{
     const choices=type==="auto"?[...new Set(all.map(r=>r[k]))]:type;
     const props={value:filters[k]||"",onChange:e=>filter({...filters,[k]:e.target.value})};
     return <label key={k}>{k}{Array.isArray(choices)?<select {...props}><option value="">All</option>{choices.map(v=><option key={v}>{v}</option>)}</select>:<input type={choices} maxLength={60} {...props}/>}</label>;
   })}<button onClick={()=>filter({})}>Clear filters</button>
   {c.create&&<button className="accent" onClick={()=>open(c.create)}>{c.create.name}</button>}</div>
   <div role="status">{message}</div>
   {note&&<p>{note}</p>}
   <Report stats={stats} charts={charts}/>
   <Table key={JSON.stringify(filters)} name={c.title} rows={rows} actions={c.actions} open={open}/>
   {Object.entries(tables).map(([name,list])=><div key={name} className="lab-log"><Table name={name} rows={list}/></div>)}
   {!!state.history.length&&<details><summary>Activity history / {state.history.length}</summary><Table name="History" rows={state.history}/></details>}
   {editor&&<Editor {...editor} save={save} close={()=>edit(null)}/>}
 </>;
}
