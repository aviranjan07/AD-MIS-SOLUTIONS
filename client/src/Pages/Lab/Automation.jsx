import {useEffect,useState} from "react";
import {Table} from "./Records";

const flows={
 "Enquiry processing":["Receive request Q-17","Validate service field","Assign Rep B","Schedule follow-up","Simulate reminder","Update report"],
 "Low stock alert":["Evaluate reorder threshold","Identify P-04 below threshold","Create reorder task","Simulate manager notice","Record alert"],
 "Leave approval":["Receive R-05","Validate leave range","Simulate manager approval","Mark approved","Simulate team notice","Record decision"]
};
const idle={status:"Idle",at:0};
export default function Automation({dirty}){
 const [flow,select]=useState(Object.keys(flows)[0]);
 const [fail,toggle]=useState(false);
 const [run,set]=useState({...idle,log:[]});
 const steps=flows[flow];
 const {status,at,log}=run;
 const busy=status==="Running"||status==="Paused";
 const condition=flow==="Low stock alert"?4<10:flow==="Leave approval"?"2026-06-16"<="2026-06-17":Boolean("Reporting");
 useEffect(()=>{
   if(status!=="Running")return;
   const timer=setTimeout(()=>set(prev=>{
     if(prev.status!=="Running")return prev;
     const failed=prev.at===1&&(fail||!condition);
     const next=prev.at+1;
     const entry={Event:prev.log.length+1,Workflow:flow,Step:steps[prev.at],Result:failed?"Failed check":"Done"};
     return {at:failed?prev.at:next,status:failed?"Failed":next===steps.length?"Completed":"Running",log:[entry,...prev.log].slice(0,500)};
   }),850);
   return ()=>clearTimeout(timer);
 },[status,at,steps,fail,condition,flow]);
 function change(next){
   dirty();
   set(prev=>({...prev,status:next,log:[{Event:prev.log.length+1,Workflow:flow,Step:"Control",Result:next},...prev.log].slice(0,500)}));
 }
 return <>
   <div className="lab-tools"><label>Workflow<select value={flow} disabled={busy} onChange={e=>{select(e.target.value);set({...idle,log});toggle(false)}}>
     {Object.keys(flows).map(k=><option key={k}>{k}</option>)}</select></label>
     <label><input type="checkbox" checked={fail} disabled={busy} onChange={()=>toggle(!fail)}/> Simulate failed check</label>
   </div>
   <p>{flow==="Low stock alert"?"P-04 · 4 units left · reorder at 10":flow==="Leave approval"?"R-05 · June 16 to 17":"Q-17 · Reporting request"} · Notifications are simulated.</p>
   <div className="lab-tools">
    <button className="accent" disabled={busy} onClick={()=>{set({...idle,log});change("Running")}}>Run</button>
    <button disabled={!busy} onClick={()=>change(status==="Paused"?"Running":"Paused")}>{status==="Paused"?"Resume":"Pause"}</button>
    <button disabled={!busy} onClick={()=>change("Cancelled")}>Cancel</button>
    <b role="status">{status} · {at} / {steps.length}</b>
   </div>
   <ol className="lab-flow">{steps.map((step,i)=><li key={step} aria-current={i===at?"step":undefined}>{step} · {i<at?"Done":i===at?status:"Waiting"}</li>)}</ol>
   <Table name="Execution history" rows={log}/>
 </>;
}
