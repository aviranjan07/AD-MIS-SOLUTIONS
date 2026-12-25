import {amount,units,check,series,sum,money,count} from "./model.js";
const fields={SKU:"text",Product:"text",Category:["Tools","Parts","Lighting"],Unit:["Each","Box"],Threshold:"text",INR:"money"};
function update(s,r,v){
 check(!s.rows.some(p=>p!==r&&p.SKU.toUpperCase()===v.SKU.toUpperCase()),"SKU already exists.");
 const {INR,...data}=v;
 Object.assign(r,data,{Threshold:units(v.Threshold,0),Cost:amount(INR)});
}
const sites=["East","West"];
function movement(name){
 return {name,fields:{Warehouse:sites,...name==="Transfer"&&{Destination:sites},Quantity:"text"},apply(s,r,v){
 const qty=units(v.Quantity),src=v.Warehouse,dst=v.Destination;
 check(sites.includes(src)&&(!dst||sites.includes(dst)),"Unknown warehouse.");
 if(name==="Transfer")check(dst&&src!==dst,"Choose a different destination.");
 if(name!=="Stock in")check(r[src]>=qty,"Insufficient stock.");
 r[src]+=name==="Stock in"?qty:-qty;
 if(name==="Transfer")r[dst]+=qty;
 check(r.East+r.West<=50000,"Product limit is 50,000 units.");
 s.moves.unshift({SKU:r.SKU,Record:r.ID,Action:name,Warehouse:src,Destination:dst||"",Quantity:qty});
 }};
}
export default {
 title:"Products",filters:{Category:"auto",Warehouse:sites,Alert:"auto"},special:["Warehouse"],
 seed:()=>({history:[],moves:[],rows:series(24,i=>({ID:"P"+i,SKU:"AX-"+i,Product:"Module "+i,Category:fields.Category[i%3],Unit:"Each",Threshold:12,Cost:i*500,East:i%15,West:i%5}))}),
 create:{name:"Add product",fields,apply(s,r,v){const p={ID:"P"+(s.rows.length+1),East:0,West:0};update(s,p,v);s.rows.unshift(p)}},
 actions:[{name:"Edit",fields,defaults:r=>({INR:r.Cost.replace(/[^0-9.]/g,"")}),apply:update},...["Stock in","Stock out","Transfer"].map(movement)],
 view(r,s,f){
 const n=f.Warehouse?r[f.Warehouse]:r.East+r.West;
 return {...r,Cost:money(r.Cost),Units:n,Alert:n===0?"Out of stock":n<=r.Threshold?"Low":"Available"};
 },
 report(rows,s,f){
 const moves=s.moves.filter(m=>rows.some(r=>r.ID===m.Record)&&(!f.Warehouse||[m.Warehouse,m.Destination].includes(f.Warehouse)));
 return {note:"Illustrative valuation. Alerts use the selected warehouse or combined units. East and West show site totals for matching products.",
 stats:{Products:rows.length,Units:sum(rows,r=>r.Units),Value:money(sum(rows,r=>r.Units*s.rows.find(p=>p.ID===r.ID).Cost)),
 Low:count(rows,r=>r.Alert==="Low"),Empty:count(rows,r=>!r.Units),
 ...Object.fromEntries(["Stock in","Stock out"].map(a=>[a,sum(moves.filter(m=>m.Action===a),m=>m.Quantity)]))},
 charts:{"Warehouse units":Object.fromEntries(sites.map(k=>[k,sum(rows,r=>r[k])]))},tables:{Movements:moves}};
 }
};
