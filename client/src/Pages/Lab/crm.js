import {amount,series,date,count,sum,money,today,percent} from "./model.js";
const stages=["New","Contacted","Qualified","Proposal","Negotiation","Won","Lost"];
const owners=["Rep A","Rep B","Rep C"];
const fields={Lead:"text",Business:"text",Interest:"text",Source:["Referral","Website","Event"],Owner:owners,Stage:stages,INR:"money",Followup:"date",Notes:"text"};
function update(r,v){
 const {INR,...data}=v;
 if(v.Followup!==r.Followup)r.Done="No";
 Object.assign(r,data,{Value:amount(INR)});
}
const active=r=>!["Won","Lost"].includes(r.Stage);
export default {
 title:"Leads",filters:{Owner:owners,Stage:stages,Reminder:"auto"},
 seed:()=>({history:[],rows:series(21,i=>({ID:"L"+i,Lead:"Contact "+i,Business:"Orbit "+i,Interest:"Reporting",Source:"Website",Owner:owners[i%3],Stage:stages[(i-1)%7],Value:i*120000,Followup:date(i),Done:"No",Notes:""}))}),
 create:{name:"Add lead",fields,apply(s,r,v){const lead={ID:"L"+(s.rows.length+1)};update(lead,v);s.rows.unshift(lead)}},
 actions:[{name:"Edit lead",fields,defaults:r=>({INR:r.Value.replace(/[^0-9.]/g,"")}),apply:(s,r,v)=>update(r,v)},
 {name:"Complete follow-up",fields:{},when:r=>active(r)&&r.Done==="No",apply(s,r){r.Done="Yes"}}],
 view:r=>({...r,Value:money(r.Value),Reminder:!active(r)?"Closed":r.Done==="Yes"?"Completed":r.Followup<today?"Overdue":r.Followup===today?"Due today":"Scheduled"}),
 report(rows,s){
 const selected=new Set(rows.map(r=>r.ID));
 const leads=[...new Map(s.rows.filter(r=>selected.has(r.ID)).map(r=>[r.ID,r])).values()];
 const reminders=leads.map(r=>this.view(r));
 const pipeline=Object.fromEntries(stages.map(k=>[k,count(leads,r=>r.Stage===k)]));
 return {stats:{Leads:leads.length,Open:count(leads,active),Won:pipeline.Won,Lost:pipeline.Lost,
 "Open pipeline":money(sum(leads.filter(active),r=>r.Value)),"Won value":money(sum(leads.filter(r=>r.Stage==="Won"),r=>r.Value)),
 "Due today":count(reminders,r=>r.Reminder==="Due today"),Overdue:count(reminders,r=>r.Reminder==="Overdue"),"Win rate":percent(pipeline.Won,pipeline.Won+pipeline.Lost)},
 charts:{"Sales pipeline":pipeline}};
 }
};
