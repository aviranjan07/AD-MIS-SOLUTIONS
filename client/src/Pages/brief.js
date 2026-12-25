import {catalog,findService} from "./catalog.js";

const reporting=["Data sources","Reporting frequency","Key performance indicators","Dashboard needs","Existing report format"];
const automation=["Current manual task","How often does it happen?","Existing tools","Input data sources","Required output","Who needs a notification?"];
const digital=["Current online presence","Setup needed","Business goals","Existing systems","Where do you need help?"];
const questions={
  "website-development":["Website type","New site or redesign?","Approximate page count","Product catalog needs","Who will update content?","Domain and hosting status","Enquiry or contact options"],
  "custom-software":["Application purpose","Approximate users","Required modules","User roles","Systems to connect","Reporting needs"],
  "business-automation":automation,
  "mis-analytics":reporting,
  "crm-development":["Lead sources","Pipeline stages","Follow-up needs","Approximate users","Reporting needs"],
  "inventory-management":["Product categories","Approximate product count","Warehouses","How stock moves","Reporting needs"],
  "excel-automation":[...automation,"Workbook version and report format"],
  "google-sheets-automation":[...automation,"Forms or approvals needed"],
  "power-bi":reporting,
  "digital-business-solutions":digital,
  "technology-consulting":digital
};
export const features={
  Build:["Admin dashboard","Authentication","User roles","Mobile-friendly interface","Content management"],
  Automate:["Workflow automation","Email notifications"],
  Analyze:["Reporting dashboard","Data import","Data export"],
  Grow:["Business email","Digital presence review"]
};
export function available(ids){
  return [...new Set([...ids.flatMap(id=>features[findService(id).category]),"External integrations","Training and handover"])];
}
export function initial(id){
  return {step:0,ids:findService(id)?[id]:[],answers:{},extras:[],complexity:"Not sure",timeline:"Flexible",
    support:"Discuss support requirements",budget:"",additional:""};
}
export function prompts(ids){
  return ids.flatMap(id=>questions[id].map(label=>({label,key:id+"/"+label,id})));
}
export function selectServices(draft,ids){
  const valid=catalog.filter(item=>ids.includes(item.id)).map(item=>item.id);
  const active=new Set(prompts(valid).map(q=>q.key));
  return {...draft,ids:valid,answers:Object.fromEntries(Object.entries(draft.answers).filter(([key])=>active.has(key))),
    extras:draft.extras.filter(x=>available(valid).includes(x))};
}
export function summarize(draft){
  const {ids,answers,extras,complexity,timeline,budget,support,additional}=draft;
  const amount=budget&&/^\d{1,12}$/.test(budget)?new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(budget)):"Prefer to discuss";
  const names=ids.map(id=>findService(id).name);
  const topic=names.length===1?names[0]:"Multiple services";
  const outline=["Services · "+(names.join(", ")||"Choose a solution"),"Features · "+(extras.join(", ")||"To discuss"),
    "Complexity · "+complexity,"Preferred timeline · "+timeline,"Customer budget · "+amount,"Support · "+support].join("\n");
  const full=[outline,...ids.map(id=>[findService(id).name,...prompts([id]).map(q=>q.label+" — "+(answers[q.key]?.trim()||"Not sure"))].join("\n")),
    "Additional requirements · "+(additional.trim()||"None specified")].join("\n\n");
  const long=full.length>5000 || new TextEncoder().encode(JSON.stringify(full)).length>8000;
  return {topic,amount,full,outline,details:long?outline+"\nDetailed requirements exceed the form limit. Please arrange a review of my full brief.":full,long};
}
