import {series,money,sum,percent} from "./model.js";
const months=series(12,i=>"2026-"+String(i).padStart(2,"0"));
const net=r=>r.Gross-r.Discount;
const sales=rows=>sum(rows,net);
function seed(){
 const rows=series(144,i=>{
 const month=months[Math.floor((i-1)/12)],index=(i-1)%12;
 const Units=1+(i*7)%11;
 return {ID:"T"+i,Order:month+"-"+Math.floor(index/2),Date:month+"-"+String(2+Math.floor(index/2)*5).padStart(2,"0"),
 Region:["North","East","South"][Math.floor(index/2)%3],Category:["Tools","Parts","Lighting","Fixtures"][index%4],
 Rep:"Rep "+(Math.floor(index/2)%2+1),Units,Gross:Units*(20000+i*50),Discount:i%3*500,Cost:Units*12000};
 });
 return {history:[],rows};
}
const match=(r,f)=>(!f.Month||r.Date.startsWith(f.Month))&&(!f.From||r.Date>=f.From)&&(!f.To||r.Date<=f.To);
export default {
 title:"Transactions",seed,filters:{Month:months,From:"date",To:"date",Region:"auto",Category:"auto",Rep:"auto"},special:["Month","From","To"],
 view:r=>({...r,Gross:money(r.Gross),Discount:money(r.Discount),Cost:money(r.Cost),Net:money(net(r))}),
 narrow:(rows,f)=>rows.filter(r=>match(r,f)),
 report(rows,s,f,base){
 const selected=new Set(rows.map(r=>r.ID)),eligible=new Set(base.map(r=>r.ID));
 const list=s.rows.filter(r=>selected.has(r.ID));
 const total=sales(list),cost=sum(list,r=>r.Cost),orders=new Set(list.map(r=>r.Order)).size;
 const previous=months[months.indexOf(f.Month)-1];
 const prior=previous&&!f.From&&!f.To?sales(s.rows.filter(r=>eligible.has(r.ID)&&r.Date.startsWith(previous))):0;
 const charts={"Monthly sales · INR":Object.fromEntries(months.filter(m=>list.some(r=>r.Date.startsWith(m))).map(m=>[m,sales(list.filter(r=>r.Date.startsWith(m)))/100]))};
 for(const key of ["Region","Category"]){
 charts[key+" · INR"]=Object.fromEntries([...new Set(list.map(r=>r[key]))].map(k=>{
 const n=sales(list.filter(r=>r[key]===k));return [k+" "+percent(n,total),n/100];
 }));
 }
 return {note:f.From&&f.To&&f.From>f.To?"End date must follow start date.":"Net sales subtract line discounts. Returns excluded. Select one full month without date bounds for prior-month growth.",
 stats:{"Net sales":money(total),Orders:orders,Units:sum(list,r=>r.Units),Cost:money(cost),"Gross profit":money(total-cost),Margin:percent(total-cost,total),"Average order":orders?money(Math.round(total/orders)):"Not available",Growth:percent(total-prior,prior)},charts};
 }
};
