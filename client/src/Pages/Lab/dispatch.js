import {series,date,today,check,count} from "./model.js";
const stages=["Pending","Confirmed","Ready for Dispatch","Dispatched","In Transit","Delivered","Cancelled"];
const transitions=Object.fromEntries(stages.map((k,i)=>[k,i<5?[stages[i+1],...i<3?["Cancelled"]:[]]:[]]));
const fields={Customer:"text",Zone:["Arc","Nova","Halo"],Courier:["Unit A","Unit B"],Dispatch:"date",Promised:"date"};
function edit(s,r,v){
 check(v.Dispatch<=v.Promised,"Dispatch must precede or match the promise.");
 Object.assign(r,v);
}
export default {
 title:"Orders",filters:{Status:stages,Zone:"auto",Overdue:"auto"},
 seed:()=>({history:[],rows:series(24,i=>({ID:"ORD-"+i,Customer:"C-"+i,Zone:fields.Zone[i%3],Courier:fields.Courier[i%2],Dispatch:date(i),Promised:date(i+2),Status:stages[(i-1)%7]}))}),
 create:{name:"New order",fields,apply(s,r,v){const order={ID:"ORD-"+(s.rows.length+1),Status:"Pending"};edit(s,order,v);s.rows.unshift(order)}},
 actions:[{name:"Schedule",fields,when:r=>stages.indexOf(r.Status)<3,apply:edit},
 {name:"Update status",when:r=>transitions[r.Status].length,fields:r=>({Status:transitions[r.Status]}),apply(s,r,v){
 check(transitions[r.Status].includes(v.Status),"Invalid transition.");r.Status=v.Status;
 }}],
 view:r=>({...r,Overdue:r.Promised<today&&transitions[r.Status].length?"Yes":"No"}),
 report(rows){
 const distribution=Object.fromEntries(stages.map(k=>[k,count(rows,r=>r.Status===k)]));
 return {stats:{Orders:rows.length,...distribution,Overdue:count(rows,r=>r.Overdue==="Yes")},charts:{"Shipment status":distribution}};
 }
};
