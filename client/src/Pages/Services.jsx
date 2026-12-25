import {directory} from "./Lab/directory";
import {lazy, Suspense, useState} from "react";
import {Link} from "react-router-dom";
import {ArrowUpRight} from "lucide-react";
import {catalog, findService} from "./catalog";
import {details} from "./details";
import laptop from "../premium/product.webp";
import forma from "../form.jpg";

const Axis=lazy(()=>import("../premium/Axis"));
const categories=["All services","Build","Automate","Analyze","Grow"];

function Preview({service}){
  if(!service) return <img className="machine" src={laptop} alt="Axis sales dashboard on a laptop"/>;
  if(service.id==="website-development") return <div className="browser-frame"><small>Forma / Website concept</small><img src={forma} alt="Forma architecture website design shown across devices"/></div>;
  if(service.id==="inventory-management") return <div className="ledger">
    <small>Stock ledger / Fictional · Warehouse A</small><h2>34 <em>units on hand</em></h2>
    {["Opening balance · 42","Received · +12","Issued · −20","Reorder below 40 · Review"].map(line=><div key={line}>{line}</div>)}</div>;
  if(service.category==="Grow")return <div className="ledger"><small>Planning worksheet / Example</small>
    <h2>{service.id==="technology-consulting"?"System review":"Launch checklist"}</h2>
    {(service.id==="technology-consulting"?["01   Interview operations","02   Map duplicate work","03   Rank pilot projects"]:["01   Verify ownership","02   Review DNS records","03   Check mail delivery"]).map(item=><div key={item}>{item}</div>)}</div>;
  return <div><small>Axis / Interactive concept · fictional data</small>
    <Suspense fallback={<p role="status">Loading simulation…</p>}><Axis mode={service.demo}/></Suspense></div>;
}

export default function Services({service,prepare}){
  const [category,setCategory]=useState(categories[0]);
  const info=details[service?.id];
  const configure="/project-estimator"+(service?"?service="+service.id:"");
  const consult=<Link className="request" to="/#contact" onClick={event=>prepare(event,service?.name||"Other","I’d like to discuss "+(service?.name||"my project")+".")}>Discuss your requirements <ArrowUpRight/></Link>;
  const list=service?info.related.map(findService):catalog.filter(item=>category===categories[0]||item.category===category);
  const words=(service?.name||"Intelligent solutions.").split(" ");
  const last=words.pop();
  return <div className="folio">
    <div className="spread">
      <div>
        <div role="navigation" aria-label="Breadcrumb"><Link to="/">Home</Link> / {service?<Link to="/services">Services</Link>:"Services"} {service&&" / "+service.category}</div>
        <h1>{words.join(" ")} <em>{last}</em></h1>
        <p>{service?.description||"Build around your business. Find a website, workflow or reporting system that fits how your team works."}</p>
        <div className="choices"><Link className="primary" to={configure}>Configure your project <ArrowUpRight/></Link>
          {service?consult:<a href="#directory">Explore our services ↓</a>}</div>
      </div>
      <Preview service={service}/>
    </div>
    {service && <>
      <section className="split"><div><small>Business challenge</small><h2>{service.problem}</h2></div>
        <div><small>Proposed approach</small><p>{info.example}</p><h3>Core capabilities</h3><p>{info.capabilities}.</p></div></section>
      <section className="split"><div><small>From brief to handover</small><h2>Project <em>scope.</em></h2><p>{info.process}</p></div>
        <dl>{Object.entries({"Typical deliverables":service.deliverables,"Technology":info.tools,"Optional enhancements":info.extras}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      <section className="split"><div><small>Scope-based quotation</small><h2>Before we <em>begin.</em></h2><Link className="request" to={"/pricing?service="+service.id}>Compare relevant packages →</Link><br/><Link className="request" to={"/portfolio?service="+service.id}>Explore related projects →</Link><div className="choices">{directory.filter(d=>d.service.id===service.id).map(d=><Link key={d.slug} to={d.url}>Launch {d.name} ↗</Link>)}</div></div>
        <div><details><summary>{info.question}</summary><p>{info.answer}</p></details>
          <details><summary>What should I bring to a consultation?</summary><p>Describe the current process and desired outcome. A fictional example is enough. Keep private data out of your brief.</p></details>{consult}</div></section>
    </>}
    <section className="index-list" id="directory">
      <small>{service?"Continue exploring":"Explore by goal"}</small><h2>{service?"Related services":"Service index"}</h2>
      {!service&&<div className="choices">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>}
      <p role="status">{list.length} services</p>
      {list.map(item=><article key={item.id}><small>{item.category}</small>
        <div><h3><Link to={"/services/"+item.id}>{item.name} <ArrowUpRight/></Link></h3><p>{details[item.id].example}</p></div>
        <Link className="request" to={"/project-estimator?service="+item.id}>Configure →</Link></article>)}
    </section>
    {!service&&<section className="split"><div><small>Choosing a starting point</small><h2>Build or <em>connect?</em></h2>{consult}</div>
      <div><p>Choose a website to attract enquiries, a shared application to manage records or automation to connect tools you already use. Start with analytics when the records exist but decisions are slow.</p>
      <h3>How we deliver</h3><p>Map the work, agree on a prototype, test it with realistic examples and document handover. Options range from Excel and Power BI to React and PostgreSQL.</p><Link className="request" to="/demos">Experience live demos →</Link></div></section>}
  </div>;
}
