import {lazy,Suspense,useEffect,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {directory} from "./directory";
import {initial,selectServices} from "../brief";
import "./lab.css";

const studios={
 crm:lazy(()=>import("./crmStudio")),
 inventory:lazy(()=>import("./inventoryStudio")),
 mis:lazy(()=>import("./misStudio")),
 workforce:lazy(()=>import("./workforceStudio")),
 dispatch:lazy(()=>import("./dispatchStudio")),
 finance:lazy(()=>import("./financeStudio")),
 automation:lazy(()=>import("./Automation"))
};
function Intro(){
 const [group,pick]=useState("All");
 return <div className="folio lab-intro">
   <small>ADSSolutions / Live demo lab</small>
   <h1>Try the tools.<em>Run the business.</em></h1>
   <p>Explore seven interactive studios with fictional records. Nothing is sent to a live business. Use invented details only. Leaving or reloading a studio clears your changes.</p>
   <div className="choices"><Link className="primary" to="/demos/crm">Launch CRM →</Link><Link to="/project-estimator">Configure your solution</Link></div>
   <section><small>Studio directory</small><h2>Choose a <em>workflow.</em></h2>
   <div className="choices">{["All","Sales","Reporting","Operations"].map(k=><button key={k} aria-pressed={group===k} onClick={()=>pick(k)}>{k}</button>)}</div>
   {directory.map((d,i)=>group==="All"||group===d.category?<article key={d.slug}>
     <small>0{i+1} / {d.category}{i<3?" · Featured":""}</small>
     <div><h3><Link to={d.url}>{d.name} ↗</Link></h3><p>{d.summary}</p></div>
     <Link to={"/services/"+d.service.id}>{d.service.name}</Link>
   </article>:null)}</section>
   <Link className="request" to="/#contact">Discuss your workflow ↗</Link>
 </div>;
}
function Workspace({demo:d,prepare,studio,setStudio}){
 const Studio=studios[d.slug];
 const [revision,reset]=useState(0);
 const changed=useRef(false);
 const menu=useRef(null);
 useEffect(()=>{
   const wide=window.matchMedia("(min-width:901px)");
   const sync=()=>{menu.current.open=wide.matches};
   sync();
   wide.addEventListener("change",sync);
   return ()=>wide.removeEventListener("change",sync);
 },[]);
 const confirm=useRef(null);
 const context="Interested in a customized solution similar to "+d.name+".";
 function configure(e){
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const draft=studio||initial();
   const additional=draft.additional.includes(context)?draft.additional:[draft.additional,context].filter(Boolean).join("\n");
   if(additional.length>12000){e.preventDefault();window.alert("Shorten your project requirements before adding another reference.");return}
   setStudio({...selectServices(draft,[...draft.ids,d.service.id]),step:0,additional});
 }
 function restart(){
   confirm.current.close();changed.current=false;reset(n=>n+1);
 }
 return <div className="lab">
   <div className="lab-warning">Interactive demonstration — fictional data. Changes do not affect any live business system. Use invented details only.</div>
   <div className="lab-shell">
   <aside><Link to="/demos">← Demo Lab</Link>
     <details ref={menu}><summary>Studios</summary>
     {directory.map(item=><Link key={item.slug} aria-current={item===d?"page":undefined} to={item.url}>{item.name}</Link>)}</details>
   </aside>
   <div className="lab-body">
     <small>{d.category} / {d.slug==="mis"?"FY sample · Jan–Dec 2026":"Demo date · 2026-06-15"}</small>
     <h1>{d.name}</h1>
     <p>{d.summary}. {d.slug==="finance"?"Illustrative MIS only. No accounting or payments. ":""}Leaving or refreshing clears this session.</p>
     <div className="lab-tools"><button onClick={()=>changed.current?confirm.current.showModal():restart()}>Reset demo</button>
       <Link to={"/portfolio/"+d.project}>Case study ↗</Link><Link to={"/services/"+d.service.id}>{d.service.name} ↗</Link></div>
     <details key={"guide"+revision}><summary>Demo guide</summary><p>{d.guide} Reset to restore the sample data.</p></details>
     <dialog ref={confirm} aria-label="Reset demo"><h3>Discard changes?</h3><p>This restores the original fictional records and clears activity.</p>
       <button onClick={()=>confirm.current.close()}>Keep working</button> <button className="accent" onClick={restart}>Reset now</button></dialog>
     <Suspense fallback={<p role="status">Opening workspace…</p>}><Studio key={revision} dirty={()=>{changed.current=true}}/></Suspense>
     <div className="lab-tools"><Link className="accent" to={"/project-estimator?service="+d.service.id} onClick={configure}>Configure a similar solution</Link>
       <Link to="/#contact" onClick={e=>prepare(e,d.service.name,context)}>Request a consultation ↗</Link></div>
   </div></div>
 </div>;
}
export default function Lab({path,Content,Missing,...props}){
 const d=directory.find(item=>item.url===path);
 const overview=path==="/demos";
 return <Content title={overview?"Live Demo Lab":d?.name||"Page not found"} description={overview?"Explore seven interactive business studios using fictional data.":d?d.summary+" in an isolated fictional demonstration.":"Explore the ADSSolutions demo lab."}>
   {overview?<Intro/>:d?<Workspace demo={d} {...props}/>:<Missing/>}
 </Content>;
}
