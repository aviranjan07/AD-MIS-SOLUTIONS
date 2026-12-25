import { findService } from "../catalog";
import { visuals } from "./visuals";

export const categories = {
  web:"Website development", software:"Custom software", crm:"CRM", inventory:"Inventory management",
  mis:"MIS and analytics", automation:"Business automation", excel:"Excel automation", sheets:"Google Sheets", bi:"Power BI"
};

// Public editorial material only. Unreleased work belongs outside the client.
const concepts = "Concept Project";
const demo = "Working Demonstration";
const rows = [
  ["forma-architecture","Forma Architecture","web","website-development crm-development","Architecture studios","A visitor remembers the curve of a facade but lacks the vocabulary to describe it.","Pair each building with a short design brief. Carry selected materials and spatial preferences into the consultation.","Editorial typography | Project gallery | Studio navigation | Guided consultation","React / SVG","Project index | Material selection | Design brief","maison-commerce axis-crm"],
  ["maison-commerce","Maison Commerce","web","website-development digital-business-solutions","Independent retailers","A shopper comparing lamps loses the room context when moving between categories.","Group objects by room and material. Preserve the current collection when opening an object sheet on a phone.","Collection navigation | Product discovery | Object details | Shopping shortlist","Responsive CSS / HTML","Collection | Object sheet | Shortlist","forma-architecture axis-inventory"],
  ["axis-mis","Axis MIS","mis","mis-analytics power-bi excel-automation","Sales managers","A single revenue number conceals how orders and margin vary by period.","Switch between seven days and six months to redraw the sales chart and compare the accompanying indicators.","Revenue curve | Order count | Gross margin | Period selector","React / SVG","Fictional series | Period state | Sales chart","executive-intelligence excel-intelligence",0],
  ["axis-crm","Axis CRM","crm","crm-development custom-software","Sales coordinators","A handoff between reps can obscure which conversation needs attention.","Advance Orbit through the sample pipeline. Watch the stage change and reset the board for another walkthrough.","Fictional leads | Pipeline stages | Advance Orbit | Reset","React / JavaScript","Sample leads | Stage state | Pipeline view","axis-automation axis-workforce",1],
  ["axis-inventory","Axis Inventory","inventory","inventory-management custom-software","Warehouse supervisors","A closing stock count alone cannot explain when an item crossed its reorder level.","Reconcile receipts and issues by warehouse. Flag a fictional item with 34 units remaining against a reorder threshold of 40.","Product catalog | Stock in and out | Reorder indicators | Movement history","SQL / Web UI","Movement log | Balance rules | Warehouse report","axis-dispatch executive-intelligence"],
  ["axis-automation","Axis Automation","automation","business-automation google-sheets-automation","Enquiry coordinators","A new request can reach the inbox without a clear owner or reminder.","Run the simulated intake sequence. Pause after assignment, resume the follow-up and notification steps, or reset the counter.","Intake | Owner assignment | Follow-up | Simulated notice | Dashboard update","React / Timers","Sample intake | Timed steps | Completion count","axis-crm sheets-automation",2],
  ["axis-workforce","Axis Workforce","software","custom-software technology-consulting","Shift planners","Leave requests and task assignments can conflict when schedules live in separate files.","Compare approved leave with attendance before assigning a shift. Restrict roster changes to a planner role.","Employee directory | Attendance | Leave requests | Task board | Employee dashboard","Role-based access / SQL","Role check | Shift register | Coverage report","axis-dispatch axis-crm"],
  ["axis-dispatch","Axis Dispatch","software automation","custom-software business-automation inventory-management","Dispatch teams","Packed orders can wait unnoticed between warehouse release and collection.","Separate orders awaiting pickup from those in transit. Review exceptions by route before closing the daily manifest.","Order register | Dispatch tracking | Delivery status | Pending orders | Operations report","Web UI / SQL","Order queue | Status events | Route summary","axis-inventory axis-automation"],
  ["axis-finance","Axis Finance","mis","mis-analytics excel-automation","Finance managers","Outstanding invoices and upcoming payments are hard to compare across due dates.","Group sample receivables and payables by age. Plot expected cash movement separately from recorded balances.","Receivables | Payables | Aging buckets | Cash flow | Balance report","SQL / Data visualization","Sample invoices | Due date buckets | Cash outlook","axis-mis executive-intelligence"],
  ["excel-intelligence","Excel Intelligence","excel mis","excel-automation mis-analytics","Sales analysts","Branch exports arrive with inconsistent headings and duplicate order references.","Check column types and duplicate keys before refreshing a sales pivot. Keep exceptions visible beside the dashboard.","Data validation | Formula checks | Pivot analysis | Sales MIS","Excel / Power Query","Branch exports | Query cleanup | Pivot dashboard","axis-mis sheets-automation"],
  ["sheets-automation","Sheets Automation","sheets automation","google-sheets-automation business-automation","Field coordinators","Incomplete form responses delay the daily team digest.","Validate each form row, hold incomplete entries for review and prepare a scheduled summary with a proposed notification step.","Form intake | Sheet reporting | Scheduled digest | Notification rules","Google Sheets / Apps Script","Form rows | Script validation | Report queue","axis-automation excel-intelligence"],
  ["executive-intelligence","Executive Intelligence","bi mis","power-bi mis-analytics inventory-management","Business leaders","Sales and stock reports use different product labels, making comparisons unreliable.","Map sales and inventory to shared product keys. Compare demand with availability before reviewing exceptions.","Sales analysis | Stock coverage | KPI dashboard | Management reporting","Power BI / Data modeling","Sales and stock | Shared dimensions | Executive report","axis-mis axis-inventory"]
];

const modes = ["axis-mis","axis-crm","axis-automation"];
const approved = new Set(["forma-architecture","maison-commerce",...modes,"axis-inventory","axis-workforce","axis-dispatch","axis-finance","excel-intelligence","sheets-automation","executive-intelligence"]);
export const projects = rows.map(([slug,title,groups,refs,users,challenge,solution,features,tech,flow,links,mode])=>{
  const live = mode !== undefined;
  const type = live ? demo : concepts;
  const tags = groups.split(" ");
  const services = refs.split(" ").map(findService);
  const related = links.split(" ");
  const gallery = visuals(slug,title,flow.split(" | "));
  const eligible = approved.has(slug) && rows.filter(r=>r[0]===slug).length===1 &&
    tags.every(t=>Object.hasOwn(categories,t)) && services.every(Boolean) &&
    (live ? modes[mode]===slug : !modes.includes(slug)) &&
    new Set(related).size===related.length && related.every(id=>id!==slug && approved.has(id)) &&
    new Set(gallery.map(g=>g.src)).size===gallery.length && gallery.length && gallery.every(g=>g.src && g.alt && g.caption);
  if(!eligible) throw Error("Invalid public portfolio catalog");
  return {slug,title,tags,services,users,challenge,solution,features,tech,flow,related,mode,type,live,gallery,
    featured:live||slug==="forma-architecture",url:"/portfolio/"+slug,
    description:type+" for "+users.toLowerCase()+". "+solution,
    context:"I would like to discuss a project similar to "+title+" ("+type+").\nPriorities: "+features};
});
export const lookup = slug=>projects.find(p=>p.slug===slug);
