import {findService} from "../catalog.js";

const entries=[
 ["crm","CRM","Sales","crm-development","Move leads through a sales pipeline","Edit a lead, change its stage to Won and compare the win rate. Complete a due follow-up."],
 ["inventory","Inventory","Operations","inventory-management","Balance stock between warehouses","Transfer units from East to West. Compare site counts and the unchanged company total."],
 ["mis","MIS","Reporting","mis-analytics","Explore twelve months of sales","Choose March and compare prior sales. Filter by region to recalculate order totals."],
 ["workforce","Workforce","Operations","custom-software","Plan attendance, leave and tasks","Record attendance, request leave for another day and approve it. Select that day to see coverage."],
 ["dispatch","Dispatch","Operations","custom-software","Track orders from scheduling to delivery","Schedule a pending order. Update its status through each stage and check the overdue count."],
 ["finance","Finance","Reporting","mis-analytics","Review outstanding invoices and aging","Record a partial payment using a fictional reference. Compare the outstanding amount and aging totals."],
 ["automation","Automation","Operations","business-automation","Simulate three business workflows","Run a workflow, pause and resume it. Enable a failed check for the next run to inspect the log."]
];
export const directory=entries.map(([slug,label,category,service,summary,guide])=>({
 slug,name:"Axis "+label+" Studio",category,service:findService(service),summary,guide,url:"/demos/"+slug,project:"axis-"+slug
}));
if(directory.length!==7||new Set(directory.map(d=>d.slug)).size!==7||directory.some(d=>!d.service))throw Error("Invalid demo directory");
