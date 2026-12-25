// Extended catalog fields are loaded only on service routes.
export const details = {
  "website-development": {
    "capabilities": "Business websites, Premium corporate websites, Landing pages, Portfolio websites, E-commerce website solutions, Responsive website development, Website redesign",
    "example": "A design studio can show projects by sector and route each brief to the right team.",
    "process": "Map pages, integrate content and forms, check basic SEO and performance, then document handover.",
    "tools": "React, responsive CSS, accessible HTML",
    "extras": "CMS, catalog, booking, payments, multilingual content or maintenance",
    "question": "Can we retain our domain?",
    "answer": "Usually, subject to domain control and a review of the existing hosting setup.",
    "related": [
      "digital-business-solutions",
      "mis-analytics"
    ]
  },
  "custom-software": {
    "capabilities": "Business management applications, Internal operational tools, Custom dashboards, Employee portals, Order management, Project tracking, Approval workflows",
    "example": "A distributor can track each order from draft through manager approval to dispatch.",
    "process": "Discover requirements, plan data architecture and roles, check integrations, test permissions and agree maintenance.",
    "tools": "React, Node.js, PostgreSQL",
    "extras": "Audit exports and legacy imports",
    "question": "Who controls access?",
    "answer": "Define a permission matrix with the business owner and test each role before release.",
    "related": [
      "crm-development",
      "inventory-management"
    ]
  },
  "business-automation": {
    "capabilities": "Repetitive task automation, Reporting automation, Workflow automation, Approval processes, Notification workflows, Data synchronization, Business system integrations",
    "example": "A field team can route a completed inspection to a reviewer and flag exceptions.",
    "process": "Map triggers and decisions, simulate failures, then agree retry and manual recovery rules.",
    "tools": "Node.js, webhooks, Apps Script",
    "extras": "Escalation rules and exception alerts",
    "question": "Will this send messages now?",
    "answer": "The simulation stays in this browser. Live delivery needs separate provider approval.",
    "related": [
      "google-sheets-automation",
      "inventory-management"
    ]
  },
  "mis-analytics": {
    "capabilities": "Daily MIS reporting, Sales reporting, Management dashboards, Stock reporting, Operational performance analysis, Monthly business reviews, KPI monitoring, Automated reporting systems",
    "example": "A wholesaler can reconcile yesterday’s invoices with regional stock balances before the morning review.",
    "process": "Collect source files, clean inconsistent codes, generate reports and visualize exceptions for management decisions.",
    "tools": "Excel, SQL, Power Query",
    "extras": "Scheduled reports and regional drill-down",
    "question": "How do we agree on a KPI?",
    "answer": "Define the source, calculation, reporting date and owner before building the view.",
    "related": [
      "power-bi",
      "excel-automation"
    ]
  },
  "crm-development": {
    "capabilities": "Lead management, Customer enquiry management, Sales pipeline, Follow-up scheduling, Customer interaction history, Internal notes, Sales dashboards, Role-based access requirements",
    "example": "An admissions team can assign course enquiries, record calls and queue the next follow-up.",
    "process": "Map lead sources, tailor stages and fields, then test follow-up visibility with each team role.",
    "tools": "React, PostgreSQL, access policies",
    "extras": "Duplicate review and territory assignment",
    "question": "Can stages match our sales process?",
    "answer": "We can agree stage names, required notes and transition permissions during discovery.",
    "related": [
      "business-automation",
      "google-sheets-automation"
    ]
  },
  "inventory-management": {
    "capabilities": "Product catalog management, Stock monitoring, Stock-in and stock-out workflows, Reorder indicators, Warehouse reporting, Inventory dashboards, Stock movement history",
    "example": "A parts supplier can check warehouse balances before approving a transfer.",
    "process": "Define units, reconcile opening stock, test receipts and issues, then review reorder thresholds.",
    "tools": "SQL, stock ledgers, dashboards",
    "extras": "Barcode capture and multi-site transfers",
    "question": "How are corrections handled?",
    "answer": "A proposed adjustment records quantity, reason and approver so movement history stays traceable.",
    "related": [
      "mis-analytics",
      "power-bi"
    ]
  },
  "excel-automation": {
    "capabilities": "Excel MIS reports, Formula-based automation, Pivot tables, Power Query workflows, Reporting templates, Data validation, Dashboard creation, Repetitive reporting improvements",
    "example": "A finance team can combine branch workbooks into a monthly variance review.",
    "process": "Inspect sample layouts, normalize columns, validate totals and document refresh instructions.",
    "tools": "Excel formulas, Power Query, PivotTables",
    "extras": "VBA macros where permitted",
    "question": "Which Excel versions work?",
    "answer": "Formulas calculate cells, Power Query imports and shapes files, and macros automate actions. Version, platform and macro policy determine suitability.",
    "related": [
      "mis-analytics",
      "digital-business-solutions"
    ]
  },
  "google-sheets-automation": {
    "capabilities": "Google Sheets reporting systems, Apps Script automation, Automated report generation, Data entry workflows, Approval systems, Form integrations, Notification workflows, Business dashboards",
    "example": "A purchasing team can collect requests in Forms and review open approvals in a shared sheet.",
    "process": "Design entry rules, map approvals, test triggers and hand over script ownership.",
    "tools": "Sheets, Forms, Apps Script",
    "extras": "Reminder digest and exception log",
    "question": "Are automated emails unlimited?",
    "answer": "Permissions, account quotas and integration requirements determine feasible volume and frequency.",
    "related": [
      "excel-automation",
      "technology-consulting"
    ]
  },
  "power-bi": {
    "capabilities": "Sales dashboards, Inventory dashboards, Financial reporting, Management reporting, Operational dashboards, Data modeling, DAX calculations, Power Query transformations",
    "example": "An operations lead can compare regional revenue with fulfilment and inventory trends.",
    "process": "Transform inputs in Power Query, model relationships, check DAX measures and plan refresh.",
    "tools": "Power BI, DAX, Power Query",
    "extras": "Row-level access design and drill-through",
    "question": "What affects sharing?",
    "answer": "Licensing, workspace access, gateway availability and refresh needs affect scope.",
    "related": [
      "technology-consulting",
      "website-development"
    ]
  },
  "digital-business-solutions": {
    "capabilities": "Google Business Profile setup, Domain configuration, Hosting configuration, Business email setup, Digital presence improvements, Website integration, Basic digital infrastructure consulting",
    "example": "A local practice can align its business listing, website and branded email.",
    "process": "Check account ownership, plan DNS changes, validate contact paths and document renewal responsibilities.",
    "tools": "DNS, business email, Google Business Profile",
    "extras": "Mailbox migration and directory cleanup",
    "question": "Is verification guaranteed?",
    "answer": "Google controls verification and ranking. Domain, hosting and email subscriptions are separate from setup.",
    "related": [
      "website-development",
      "custom-software"
    ]
  },
  "technology-consulting": {
    "capabilities": "Business technology assessment, Software requirements planning, Reporting strategy, Automation opportunity assessment, Technology selection, Application architecture planning, Digital transformation roadmaps, Practical technology training",
    "example": "A growing retailer can decide whether to improve a workbook or commission a shared application.",
    "process": "Interview users, prioritize constraints, compare architectures and outline a phased roadmap.",
    "tools": "Process mapping, data models, architecture diagrams",
    "extras": "Team workshops and practical training",
    "question": "What will the review include?",
    "answer": "Agree the interview list, decision criteria and written recommendations in scope. Implementation is separate.",
    "related": [
      "custom-software",
      "business-automation"
    ]
  }
};
