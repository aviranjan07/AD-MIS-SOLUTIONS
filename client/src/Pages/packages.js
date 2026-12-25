// Commercial proposals stay outside the client.
const conditions={
  "Websites": [
    "Domain and hosting",
    "Content updates and browser checks",
    "Page types and available content"
  ],
  "Reporting": [
    "Source access and tool licenses",
    "Review refresh failures",
    "Inputs, sample formats and KPIs"
  ],
  "Software": [
    "Hosting and identity services",
    "Security updates and user support",
    "Roles and data volumes"
  ],
  "Automation": [
    "Provider permissions and quotas",
    "Review logs and API changes",
    "Triggers, frequency and exceptions"
  ],
  "Digital": [
    "Provider accounts and verification",
    "Check renewal dates",
    "Ownership and current providers"
  ]
};
const options=[
  ["Websites","website-development","Business Website","Introduce a practice","Service pages and enquiry form","Booking","Copywriting"],
  ["Websites","website-development","Premium Website","Present a brand portfolio","Art direction and responsive layouts","CMS","Photography"],
  ["Websites","website-development","E-commerce Website","Show a product range","Catalog and cart prototype","Checkout integration","Gateway fees"],
  ["Websites","custom-software","Custom Web Application","Offer a self-service workspace","Data forms and account flows","SSO","Identity provider fees"],
  ["Reporting","excel-automation","Excel MIS","Reconcile branch files","Refreshable workbook and validation","Macros","Office licenses"],
  ["Reporting","google-sheets-automation","Google Sheets Reporting","Share team results","Entry sheet and summary tabs","Triggers","Workspace fees"],
  ["Reporting","power-bi","Power BI Dashboard","Compare sales regions","Data model and report views","Gateway setup","Viewer licenses"],
  ["Reporting","mis-analytics","Custom Reporting System","Unify monthly reviews","KPI dictionary and management reports","Scheduled refresh","Source repair"],
  ["Software","crm-development","CRM System","Organize leads","Pipeline and follow-up views","Import history","Data cleansing"],
  ["Software","inventory-management","Inventory Management","Track stock movements","Catalog and movement ledger","Barcode support","Hardware"],
  ["Software","custom-software","Custom Business Application","Coordinate approvals","Role-based screens and workflows","ERP connector","Legacy migration"],
  ["Automation","business-automation","Workflow Automation","Route approvals","Trigger map and exception handling","Escalation","Messaging charges"],
  ["Automation","mis-analytics","Reporting Automation","Refresh recurring reports","Source checks and report schedule","Delivery alerts","Data subscriptions"],
  ["Automation","google-sheets-automation","Apps Script Automation","Process form responses","Script and trigger documentation","Approval digest","Quota increases"],
  ["Automation","business-automation","Custom Integration","Synchronize records","Field mapping and retry logic","Monitoring","API usage fees"],
  ["Digital","digital-business-solutions","Google Business Profile Setup","Prepare a listing","Profile inputs and verification guidance","Website links","Ranking guarantees"],
  ["Digital","digital-business-solutions","Domain and Hosting Assistance","Prepare a site launch","DNS plan and hosting checks","Business email","Renewal fees"],
  ["Digital","technology-consulting","Digital Infrastructure Consultation","Choose a platform","Systems review and roadmap","Team workshop","Implementation"]
];
export const packages=options.map(([category,service,name,use,included,optional,excluded])=>{
  const [dependencies,maintenance,requirements]=conditions[category];
  return {id:name.toLowerCase().replaceAll(" ","-"),category,service,name,use,included,optional,excluded,
    dependencies,maintenance,requirements,approved:false,displayPrice:false,baseMinor:null,currency:"INR"};
});
