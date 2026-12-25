import { Plus, ArrowDown } from "lucide-react";

import { catalog } from "../catalog";

export function ServiceDetails({index,action}) {
  const {problem,deliverables} = catalog[index];
  return <><p className="problem">{problem}</p><small>Typical deliverables</small>
    <p>{deliverables}</p>{action}</>;
}

export function Positioning() {
  return <div className="position">
    <small>Digital Solutions &amp; Business Automation Studio</small>
    <h2>From daily work<br/><em>to decisions.</em></h2>
    <dl>{[
      ["Build","Capture requests with websites and custom software."],
      ["Automate","Route each request to the right person."],
      ["Analyze","Turn the records into MIS reports and dashboards."],
      ["Teach","Train your team to use and maintain the process."]
    ].map(([name,copy])=><div key={name}><dt>{name}</dt><dd>{copy}</dd></div>)}</dl>
    <a href="#ecosystem">See how the layers connect <ArrowDown/></a>
  </div>;
}

const industries = [
  ["Retail","Compare daily sales by store and flag items running low."],
  ["Wholesale & distribution","Track orders from stock allocation to dispatch."],
  ["Manufacturing","Compare planned output with production and material usage."],
  ["Professional services","Assign leads and schedule proposal follow-ups."],
  ["Small & medium enterprises","Consolidate finance and operations into a management report."],
  ["Service businesses","Route job requests and track visits through completion."]
];

function Directory({rows}) {
  return <dl className="directory">{rows.map(([title,text])=>
    <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>;
}

export function Industries() {
  return <section id="industries" className="section columns">
    <div><small>Industry applications</small><h2>What could this <em>look like?</em></h2>
      <p>Examples of systems we can design around the way your business operates.</p></div>
    <Directory rows={industries}/>
  </section>;
}

export function Process() {
  const steps = [
    ["Discover","Walk through one real task to identify delays and requirements."],
    ["Design","Agree on the screens, data flow and system architecture."],
    ["Develop","Build the agreed features and connect the necessary tools."],
    ["Validate","Test everyday tasks, edge cases and recovery from errors."],
    ["Deliver","Prepare documentation, handover or an approved deployment."],
    ["Support","Plan maintenance, training and improvements within the agreed scope."]
  ];
  return <section id="process" className="section">
    <small>Proposed delivery process</small><h2>How we <em>work together.</em></h2>
    <ol className="steps">{steps.map(([title,copy])=>
      <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}</ol>
  </section>;
}

export function Academy({action}) {
  return <section id="academy" className="section academy">
    <div className="columns">
      <div><small>ADSolutions Academy / Self-paced</small><h2>Learn by <em>building.</em></h2>
        <p>Work through four free short courses with hands-on exercises and quick checks. Your progress stays on this device.</p>
        <a className="request" href="/academy">Explore courses →</a>
        {action}</div>
      <Directory rows={[
        ["01 / Spreadsheets","Microsoft Excel and Google Sheets"],
        ["02 / Reporting","MIS reporting and Power BI"],
        ["03 / Automation","Google Apps Script and business automation"],
        ["04 / Development","Website development and React"]
      ]}/>
    </div>
  </section>;
}

const quotes = [
  ["Website solutions","Pages, features, content and integrations"],
  ["Reporting and analytics","Sources, data quality, metrics and refresh cycles"],
  ["Business software","User roles, records, workflows and migration"],
  ["Automation solutions","Triggers, decisions, exceptions and connected tools"]
];

export function Pricing({request}) {
  return <section id="pricing" className="section">
    <small>Scope-based pricing</small><h2>What shapes <em>your quote?</em></h2>
    <p>Tell us what needs to change. We’ll clarify the deliverables and support you need before quoting.</p>
    <div className="quotes">{quotes.map(([title,text])=>
      <div key={title}><h3>{title}</h3><p>{text}</p>{request(title,"Request a Quote")}</div>)}</div>
  </section>;
}

export function Expertise() {
  return <section id="technology" className="section columns">
    <div><small>Technology expertise</small><h2>Tools for <em>the task.</em></h2></div>
    <Directory rows={[
      ["Website frontend","React, JavaScript, HTML, CSS and Vite"],
      ["Application backend","Node.js, Express, PostgreSQL and Supabase"],
      ["Reporting & automation services","Excel, Google Sheets, Google Apps Script and Power BI"],
      ["Planned infrastructure","Cloudflare, Render, domain and hosting configuration"]
    ]}/>
  </section>;
}

export function About() {
  return <section id="about" className="section">
    <small>Why ADSolutions</small><h2>Build. Automate.<br/><em>Analyze. Teach.</em></h2>
    <div className="columns"><p>We start with the decision your team needs to make. Then we trace the records, tools and handoffs behind it.</p>
      <p>Try the <a href="#demo">Axis demo</a> to see how an enquiry becomes a follow-up and a report. Our approach pairs maintainable software with clear project updates, documentation and agreed training.</p></div>
  </section>;
}

const questions = [
  ["What services does ADSolutions provide?","We design websites, custom applications, workflow automation, management reports and dashboards."],
  ["Can you automate Excel and Google Sheets reports?","Yes. We can combine source files, validate entries and schedule summaries using spreadsheet tools and Apps Script."],
  ["Can you build a custom CRM?","Yes. We can map your sales stages, enquiry fields, assignment rules and follow-up process."],
  ["Can you create Power BI dashboards?","Yes. We can define metrics, model your data and design dashboards around the decisions your team makes."],
  ["Do you develop websites for small businesses?","Yes. A project can start with service pages and an enquiry form, with room for future integrations."],
  ["How is project pricing determined?","We review features, data sources, integrations, handover and support needs before preparing a quote."],
  ["Can my existing systems be improved?","We can review what works today and recommend focused improvements, integrations or a phased replacement."],
  ["Do you provide training and support?","Training and maintenance can be included by agreement. The self-paced Academy is separate from project handover."],
  ["How do I request a consultation?",<>Use the <a href="#contact">project enquiry form</a> and describe your current process and desired outcome.</>]
];

export function Questions() {
  return <section id="faq" className="section columns">
    <div><small>Frequently asked questions</small><h2>Before we <em>begin.</em></h2></div>
    <div>{questions.map(([title,answer])=><details key={title}>
      <summary>{title}<Plus aria-hidden="true"/></summary><p>{answer}</p>
    </details>)}</div>
  </section>;
}
