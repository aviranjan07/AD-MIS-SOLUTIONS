import {useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {packages} from "./packages";
import {findService} from "./catalog";

export default function Pricing({prepare}){
  const [params]=useSearchParams();
  const service=findService(params.get("service"));
  const [group,setGroup]=useState(service?.name||"Websites");
  const list=packages.filter(item=>service && group===service.name?item.service===service.id:item.category===group);
  return <div className="folio">
    <div role="navigation" aria-label="Breadcrumb"><Link to="/">Home</Link> / Pricing</div>
    <div className="price-head"><h1>Clear scope.<br/><em>Intelligent investment.</em></h1>
      <div><small>Scope-based pricing</small><p>Compare starting points for your project. We’ll confirm deliverables, dependencies and costs after reviewing your brief.</p>
      <Link className="request" to="/project-estimator">Configure your project →</Link></div></div>
    <section><h2>Compare packages</h2>
      <div className="choices">{[...(service?[service.name]:[]),...new Set(packages.map(x=>x.category))].map(g=>
        <button key={g} aria-pressed={g===group} onClick={()=>setGroup(g)}>{g}</button>)}</div>
      <p role="status">{list.length} proposed options</p>
      <div className="comparison">{list.map(item=><article key={item.id}>
        <small>{item.use}</small><h3>{item.name}</h3>
        <dl>{Object.entries({"Proposed scope":item.included,"Optional":item.optional,"Excluded":item.excluded,"Depends on":item.dependencies,"Maintenance to discuss":item.maintenance,"For your quote":item.requirements}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <Link className="request" to="/#contact" onClick={e=>prepare(e,findService(item.service).name,"Quote request · "+item.name+"\nProposed scope · "+item.included+"\nTo discuss · "+item.requirements)}>Request a Quote ↗</Link>
        <Link to={"/project-estimator?service="+item.service}>Configure service →</Link>
      </article>)}</div>
    </section>
    <section className="split"><h2>Quote <em>questions.</em></h2><div>
      <details><summary>Are external costs included?</summary><p>Hosting, domain renewals, licenses and usage charges depend on the provider and are separate unless explicitly included.</p></details>
      <details><summary>What happens after handover?</summary><p>Discuss training, maintenance and response needs in your brief. Support terms require a separate agreement.</p></details>
      <details><summary>Can I combine packages?</summary><p>Select multiple services in Project Studio. We’ll review shared work before quoting.</p></details>
      <Link className="request" to="/#contact">Discuss your requirements →</Link>
    </div></section>
  </div>;
}
