export const today="2026-06-15";
export const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
export const sum=(rows,get)=>rows.reduce((n,r)=>n+get(r),0);
export const count=(rows,test)=>rows.filter(test).length;
export const percent=(n,d)=>d?(100*n/d).toFixed(1)+"%":"Not available";
export const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i+1));
export const date=i=>"2026-06-"+String(i).padStart(2,"0");
export function check(ok,message){if(!ok)throw Error(message)}
export function amount(v){
 check(/^\d{1,7}(\.\d{1,2})?$/.test(v),"Use up to seven digits and two decimals.");
 const [whole,fraction=""]=v.split(".");
 return Number(whole)*100+Number(fraction.padEnd(2,"0"));
}
export function units(v,min=1){
 check(/^\d{1,5}$/.test(v)&&Number(v)>=min,"Enter a whole quantity from "+min+" to 99999.");
 return Number(v);
}
export function csv(rows,columns){
 const quote=v=>{
   const text=String(v??"");
   const guard=/^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋－＠\t\r\n]/u.test(text)?"'":"";
   return '"'+guard+text.replaceAll('"','""')+'"';
 };
 return "\ufeff"+[columns,...rows.map(r=>columns.map(k=>r[k]))].map(row=>row.map(quote).join(",")).join("\r\n");
}
export function download(rows,name){
 if(!rows.length)return;
 const data=csv(rows,Object.keys(rows[0]));
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));
 a.download="Axis-demo-"+name+".csv";
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
export function transact(state,action,id,values){
 check(state.history.length<500,"Session limit reached. Reset the demo.");
 const copy=structuredClone(state);
 const row=copy.rows.find(r=>r.ID===id);
 if(id)check(row,"Unknown record.");
 // Validate the transaction boundary even when a form is bypassed.
 const fields=typeof action.fields==="function"?action.fields({...row,
   Pending:copy.leave?.filter(l=>l.Employee===id&&l.Status==="Pending").map(l=>l.ID).join(", "),
   Tasks:copy.tasks?.filter(t=>t.Employee===id).map(t=>t.ID).join(", ")
 }):action.fields;
 check(Object.keys(values).every(k=>Object.hasOwn(fields,k)),"Unexpected field.");
 const clean={};
 for(const [key,type] of Object.entries(fields)){
   const v=values[key]??"";
   check(typeof v==="string"&&(v.trim()||key==="Notes")&&v.length<=(key==="Notes"?160:48),"Invalid "+key);
   clean[key]=v.trim();
   if(Array.isArray(type))check(type.includes(clean[key]),"Invalid "+key);
   if(type==="date")check(/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v),"Invalid date.");
 }
 action.apply(copy,row,clean);
 check(copy.rows.length<=100,"Maximum 100 records.");
 copy.history.unshift({Event:copy.history.length+1,Action:action.name,Record:id||copy.rows[0].ID,Details:Object.values(values).join(" / ")});
 return copy;
}
