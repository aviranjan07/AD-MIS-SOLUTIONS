import {series,date,today,money,sum,check,amount} from "./model.js";
const types=["Receivable","Payable"];
const buckets=["Not due","1–30 days","31–60 days","61–90 days","Over 90 days"];
function balance(r){return r.Amount-r.Paid}
function age(r){
 const days=(Date.parse(today)-Date.parse(r.Due))/86400000;
 return !balance(r)?"Settled":buckets[days<=0?0:Math.min(Math.ceil(days/30),4)];
}
export default {
 title:"Invoices",filters:{Type:types,Status:"auto",Aging:"auto"},
 seed:()=>({history:[],payments:[],rows:series(24,i=>({ID:"INV-"+i,Party:"Firm "+i,Type:types[i%2],Issued:"2026-01-01",Due:"2026-0"+(2+i%5)+"-"+date(i).slice(-2),Amount:i*100000,Paid:0}))}),
 create:{name:"New invoice",fields:{Invoice:"text",Party:"text",Type:types,Issued:"date",Due:"date",INR:"money"},apply(s,r,v){
 const {Invoice,INR,...rest}=v;
 check(!s.rows.some(x=>x.ID.toUpperCase()===Invoice.toUpperCase()),"Duplicate invoice.");
 check(v.Issued<=v.Due&&v.Issued<=today,"Check invoice and due dates against the demo date.");
 const Amount=amount(INR);check(Amount>0,"Enter a positive amount.");
 s.rows.unshift({ID:Invoice,...rest,Amount,Paid:0});
 }},
 actions:[{name:"Record payment",when:r=>r.Status!=="Paid",fields:{Reference:"text",INR:"money"},apply(s,r,v){
 const n=amount(v.INR);
 check(!s.payments.some(x=>x.Reference.toUpperCase()===v.Reference.toUpperCase()),"Duplicate reference.");
 check(n>0&&n<=balance(r),"Payment must be positive and within the balance.");
 r.Paid+=n;s.payments.unshift({Reference:v.Reference,Invoice:r.ID,Type:r.Type,Amount:money(n),Date:today});
 }}],
 view:r=>({...r,Amount:money(r.Amount),Paid:money(r.Paid),Outstanding:money(balance(r)),Status:!balance(r)?"Paid":r.Paid?"Partially paid":"Unpaid",Aging:age(r)}),
 report(rows,s){
 const invoices=s.rows.filter(r=>rows.some(x=>x.ID===r.ID));
 const stats={},charts={};
 for(const type of types){
 const subset=invoices.filter(r=>r.Type===type);
 stats[type]=money(sum(subset,balance));
 stats["Overdue "+type]=money(sum(subset.filter(r=>r.Due<today),balance));
 stats[type==="Receivable"?"Incoming":"Outgoing"]=money(sum(subset,r=>r.Paid));
 charts[type+" aging · INR"]=Object.fromEntries(buckets.map(k=>[k,sum(subset.filter(r=>age(r)===k),balance)/100]));
 }
 return {stats,charts,tables:{Payments:s.payments.filter(p=>rows.some(r=>r.ID===p.Invoice))}};
 }
};
