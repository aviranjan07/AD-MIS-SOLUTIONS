import {series,today,check,count,percent} from "./model.js";
const statuses=["Present","Absent","Half Day","On Leave","Not Recorded"];
const fields={Alias:"text",Department:["Studio","Operations","Sales"],Role:"text"};
const covers=(l,id,d)=>l.Employee===id&&l.Status==="Approved"&&l.Start<=d&&l.End>=d;
const assigned=(list,id)=>list.filter(x=>x.Employee===id);
export default {
 title:"Employees",filters:{Department:"auto",Day:"date"},special:["Day"],
 seed:()=>({history:[],rows:series(15,i=>({ID:"E"+i,Alias:"Member "+i,Department:fields.Department[i%3],Role:"Associate"})),attendance:[],leave:[],tasks:[]}),
 create:{name:"Add employee",fields,apply(s,r,v){s.rows.unshift({ID:"E"+(s.rows.length+1),...v})}},
 actions:[{name:"Edit",fields,apply:(s,r,v)=>Object.assign(r,v)},
 {name:"Attendance",fields:{Date:"date",Attendance:statuses},defaults:r=>({Date:r.Day}),apply(s,r,v){
 check(!s.leave.some(l=>covers(l,r.ID,v.Date)),"Approved leave covers this date.");
 const old=s.attendance.find(a=>a.Employee===r.ID&&a.Date===v.Date);
 if(old)Object.assign(old,v);else s.attendance.push({Employee:r.ID,...v});
 }},
 {name:"Request leave",fields:{Start:"date",End:"date"},apply(s,r,v){
 check(v.Start<=v.End,"Check date order.");
 s.leave.push({ID:"R"+(s.leave.length+1),Employee:r.ID,...v,Status:"Pending"});
 }},
 {name:"Review leave",when:r=>r.Pending,fields:r=>({Request:r.Pending.split(", "),Decision:["Approved","Rejected","Cancelled"]}),apply(s,r,v){
 const l=s.leave.find(x=>x.ID===v.Request&&x.Employee===r.ID&&x.Status==="Pending");check(l,"Unknown pending request.");
 if(v.Decision==="Approved"){
 check(!s.leave.some(x=>x.Employee===r.ID&&x.Status==="Approved"&&x.Start<=l.End&&x.End>=l.Start),"Overlapping leave.");
 check(!s.attendance.some(x=>x.Employee===r.ID&&x.Date>=l.Start&&x.Date<=l.End&&!["Not Recorded","On Leave"].includes(x.Attendance)),"Existing attendance conflicts.");
 }
 l.Status=v.Decision;
 }},
 {name:"Assign task",fields:{Title:"text"},apply(s,r,v){s.tasks.push({ID:"T"+(s.tasks.length+1),Employee:r.ID,...v,Status:"To Do"})}},
 {name:"Task status",when:r=>r.Tasks,fields:r=>({Task:r.Tasks.split(", "),Status:["To Do","In Progress","Completed"]}),apply(s,r,v){
 const task=s.tasks.find(t=>t.Employee===r.ID&&t.ID===v.Task);check(task,"Unknown task.");task.Status=v.Status;
 }}],
 view(r,s,f){
 const Day=f.Day||today;
 const Attendance=s.leave.some(l=>covers(l,r.ID,Day))?"On Leave":assigned(s.attendance,r.ID).find(a=>a.Date===Day)?.Attendance||"Not Recorded";
 return {...r,Day,Attendance,Pending:assigned(s.leave,r.ID).filter(l=>l.Status==="Pending").map(l=>l.ID).join(", "),Tasks:assigned(s.tasks,r.ID).map(t=>t.ID).join(", ")};
 },
 report(rows,s){
 const include=x=>rows.some(r=>r.ID===x.Employee);
 const Tasks=s.tasks.filter(include),Leave=s.leave.filter(include);
 const n=k=>count(rows,r=>r.Attendance===k);
 const eligible=rows.length-n("On Leave");
 return {note:"All active staff except those on leave count toward attendance. Missing days count as zero. Approved leave sets On Leave for covered days. Recording the same day corrects it.",
 stats:{Active:rows.length,Recorded:rows.length-n("Not Recorded"),Present:n("Present"),Attendance:percent(n("Present")+n("Half Day")/2,eligible),Pending:count(Leave,l=>l.Status==="Pending"),Open:count(Tasks,t=>t.Status!=="Completed"),Completed:count(Tasks,t=>t.Status==="Completed")},
 tables:{Leave,Tasks,Attendance:s.attendance.filter(include)}};
 }
};
