import {directory} from "../Lab/directory";
import { lazy, Suspense, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { projects, lookup, categories } from "./projects";
import { initial,selectServices } from "../brief";
import "./portfolio.css";

const Gallery=lazy(()=>import("./Gallery"));
const Axis=lazy(()=>import("../../premium/Axis"));

function Cover({project,priority=false}){
  const [failed,fail]=useState(false);
  const image=project.gallery[0];
  return <div className="pf-cover">{failed?<span>{image.alt}</span>:
    <img src={image.src} alt={image.alt} loading={priority?"eager":"lazy"} onError={()=>fail(true)}/>}</div>;
}
function Label({p}){
  return <small>{categories[p.tags[0]]} / <strong>{p.type}</strong></small>;
}
function Card({p}){
  return <article>
    <Cover project={p}/><Label p={p}/>
    <h3>{p.title}</h3><p>{p.solution}</p><small>{p.tech}</small>
    <div className="choices"><Link className="request" aria-label={"View case study for "+p.title} to={p.url}>View case study ↗</Link>
      {p.live&&<Link to={p.url+"#simulation"}>Try {p.title}</Link>}</div>
  </article>;
}
function Collection(){
  const [params,setParams]=useSearchParams();
  const [query,search]=useState("");
  const category=params.get("category");
  const service=projects.flatMap(p=>p.services).find(s=>s.id===params.get("service"));
  const active=Object.hasOwn(categories,category)?category:"";
  const kind=["featured","demo","concept"].includes(params.get("show"))?params.get("show"):"";
  const matches=projects.filter(p=>(!active||p.tags.includes(active))&&(!service||p.services.includes(service))&&
    (!kind||(kind==="featured"?p.featured:kind==="demo"?p.live:!p.live))&&
    [p.title,p.solution,p.features,p.tech,...p.tags.map(t=>categories[t])].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function filter(category,show){
    setParams({...category&&{category},...show&&{show}},{preventScrollReset:true});
  }
  return <>
    <div className="pf-lead">
      <div><small>Portfolio / Selected work</small><h1>Work that <em>speaks.</em></h1>
        <p>Explore digital storefronts, reporting tools and software for the people who run daily operations.</p>
        <div className="choices"><a className="primary" href="#collection">Explore our work ↓</a><Link to="/project-estimator">Configure your project</Link></div>
      </div>
      <div><Cover project={projects[0]} priority/><Label p={projects[0]}/><h2>Forma <em>Architecture</em></h2>
        <p>{projects[0].solution}</p><Link className="request" to={projects[0].url}>View Forma case study ↗</Link></div>
    </div>
    <section><small>Featured / Interactive software</small><h2>Inside <em>Axis.</em></h2>
      <div className="pf-grid pf-three">{projects.filter(p=>p.live&&p.featured).map(p=><Card key={p.slug} p={p}/>)}</div></section>
    <section id="collection"><h2>Project <em>index.</em></h2>
      <div className="choices">
        <label>Search projects<input type="search" placeholder="Name, feature or tool" value={query} onChange={e=>search(e.target.value)}/></label>
        <label>Category<select value={active} onChange={e=>filter(e.target.value,kind)}><option value="">All categories</option>
          {Object.entries(categories).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>Collection<select value={kind} onChange={e=>filter(active,e.target.value)}>
          <option value="">All projects</option><option value="featured">Featured</option><option value="demo">Working demonstrations</option><option value="concept">Concepts</option>
        </select></label>
        <button onClick={()=>{search("");filter("","")}}>Clear filters ×</button>
      </div>
      <p role="status">{matches.length} {matches.length===1?"project":"projects"}{service?" for "+service.name:""}{!matches.length&&" · Try another keyword or clear filters."}</p>
      <div className="pf-grid">{matches.map(p=><Card key={p.slug} p={p}/>)}</div>
    </section>
    <section><h2>From brief to <em>handover.</em></h2>
      <p>Map a real task, prototype the interface, then test exceptions with sample data. We match the workflow to a website, custom application, spreadsheet or reporting model and agree on access and support before handover.</p>
      <Link className="request" to="/#contact">Request a consultation ↗</Link></section>
  </>;
}
function Study({p,prepare,studio,setStudio}){
  const first=p.services[0];
  const demo=directory.find(d=>d.project===p.slug);
  const index=projects.indexOf(p);
  function configure(e){
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const base=studio||initial();
    const next=selectServices(base,[...base.ids,first.id]);
    const additional=[base.additional,p.context].filter(Boolean).join("\n");
    if(!base.additional.includes(p.context)&&additional.length>12000){
      e.preventDefault();window.alert("Shorten your existing requirements in Project Studio before adding this reference.");return;
    }
    setStudio({...next,step:0,additional:base.additional.includes(p.context)?base.additional:additional});
  }
  return <>
    <div role="navigation" aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/portfolio">Portfolio</Link> / {p.title}</div>
    <div className="pf-lead"><div><Label p={p}/><h1>{p.title}</h1><p>{p.solution}</p>
      <div className="choices"><a className="primary" href={p.live?"#simulation":"#visuals"}>{p.live?"Try working demo":"Explore visuals"} ↓</a>
      {demo&&<Link className="request" to={demo.url}>Launch full demo ↗</Link>}<a href="#similar">Build something similar</a></div></div><Cover project={p} priority/></div>
    <section className="pf-grid"><div><small>For {p.users}</small><h2>The <em>challenge.</em></h2><p>{p.challenge}</p></div>
      <div><small>{p.live?"Working interactions":"Proposed solution"}</small><h2>Core <em>capabilities.</em></h2>
      <ul>{p.features.split(" | ").map(f=><li key={f}>{f}</li>)}</ul></div></section>
    {p.live&&<section id="simulation"><small>Demonstration environment · Fictional data</small><h2>Try <em>{p.title}.</em></h2>
      <Suspense fallback={<p role="status">Loading demonstration…</p>}><Axis mode={p.mode}/></Suspense></section>}
    <div id="visuals"><Suspense fallback={<p role="status">Loading previews…</p>}><Gallery items={p.gallery}/></Suspense></div>
    <section id="architecture"><small>{p.live?"Demo implementation":"Suggested architecture"} / {p.tech}</small>
      <h2>How it <em>flows.</em></h2><ol className="pf-flow">{p.flow.split(" | ").map((step,i)=><li key={step}><small>0{i+1}</small>{step}</li>)}</ol>
      <p>{p.live?"React keeps the interaction in this page. Reload to start over. No external delivery, database or account connection.":"Start with a prototype for "+p.users.toLowerCase()+". Validate the steps with sample scenarios before implementation. These illustrations describe a proposal. No production system, downloads or real transactions are available."}</p>
      <h3>Related services</h3><div className="choices">{p.services.map(s=><Link key={s.id} to={"/services/"+s.id}>{s.name} ↗</Link>)}</div>
    </section>
    <section id="similar"><small>Project consultation</small><h2>Build something <em>similar.</em></h2>
      <div className="choices"><Link className="primary" to={"/project-estimator?service="+first.id} onClick={configure}>Configure your project</Link>
      <Link className="request" to="/#contact" onClick={e=>prepare(e,first.name,p.context)}>Discuss this solution ↗</Link></div>
    </section>
    <section id="related"><h2>Related <em>projects.</em></h2><div className="pf-grid">{p.related.map(id=><Card key={id} p={lookup(id)}/>)}</div>
      <nav aria-label="More projects" className="pf-grid">{[-1,1].map(n=>{
        const item=projects[(index+n+projects.length)%projects.length];
        return <Link key={n} to={item.url}>{n<0?"← Previous":"Next →"} / {item.title} · {categories[item.tags[0]]}</Link>;
      })}</nav>
    </section>
  </>;
}
export default function Portfolio({path,Content,Missing,...props}){
  const overview=path==="/portfolio";
  const p=lookup(path.slice("/portfolio/".length));
  return <Content title={overview?"Portfolio":p?.title||"Page not found"} description={overview?"Explore ADSSolutions design concepts and interactive demonstrations with fictional data.":(p&&p.description+(directory.some(d=>d.project===p.slug)?" Interactive sandbox available.":""))||"Browse the ADSSolutions project collection."}>
    {!overview&&!p?<Missing/>:<div className="folio pf">{overview?<Collection/>:<Study p={p} {...props}/>}</div>}
  </Content>;
}
