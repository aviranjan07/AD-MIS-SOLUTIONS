import { useState } from "react";
import form from "./form.jpg";
import { ArrowDown, ArrowUpRight, Activity, Users, Workflow, Check, Play, Layers } from "lucide-react";
import "./Concepts.css";

const tools = [
  { name: "MIS", icon: Activity, title: "Business analytics", copy: "Bring sales, orders and margins into one report. Switch reporting periods to see how demand changes." },
  { name: "CRM", icon: Users, title: "Customer software", copy: "Connect your website to a sales pipeline. Move an enquiry from the first conversation to a proposal." },
  { name: "Workflow", icon: Workflow, title: "Intelligent automation", copy: "Route new enquiries, assign ownership and schedule follow-ups without copying data between tools." },
];

function Report() {
  const [period, setPeriod] = useState(0);
  const values = period ? [18,42,23,60,49,78,61,84,70,91,76,96] : [38,24,50,36,70,56,84];
  const points = values.map((v, i) => [600 * i / (values.length - 1), 155 - v * 1.45]);
  const line = points.slice(1).reduce((d,[x,y],i) => {
    const mid = (points[i][0] + x) / 2;
    return d + ' C' + mid + ' ' + points[i][1] + ' ' + mid + ' ' + y + ' ' + x + ' ' + y;
  }, 'M' + points[0].join(' '));
  return <>
    <div className="row"><strong>Sales overview</strong>
      <button onClick={() => setPeriod(1-period)}>{period ? "12 months" : "7 days"} ↻</button>
    </div>
    <div className="metrics" aria-live="polite">
      <div>Revenue<b>{period ? "₹84,60,000" : "₹2,48,500"}</b></div>
      <div>Orders<b>{period ? "4,230" : "142"}</b></div>
      <div>Margin<b>{period ? "24.8" : "21.6"}%</b></div>
    </div>
    <svg key={period} className="plot" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Fictional revenue trends upward across the selected period">
      <defs><linearGradient id="wash" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".46"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
      <path d={line+' L600 160 H0Z'} fill="url(#wash)"/>
      <path d={line} fill="none" stroke="currentColor" strokeWidth="3"/>
      {points.map(([x,y]) => <circle key={x} cx={x} cy={y} r="4" fill="currentColor"/>)}
    </svg>
    <div className="row">{(period ? ["Jan","Mar","May","Jul","Sep","Nov","Dec"] : ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]).map(day => <span key={day}>{day}</span>)}</div>
  </>;
}

function Pipeline() {
  const [moved, setMoved] = useState(false);
  return <>
    <div className="row"><strong>Sales pipeline</strong><button onClick={() => setMoved(!moved)}>{moved ? "Reset" : "Advance Orbit →"}</button></div>
    <div className="lanes" aria-live="polite">
      {["Enquiry","Discovery","Proposal"].map((name,i) => <div key={name}>{name}
        <b>{["Aster","Flint","Sora"][i]}</b>{i === (moved ? 2 : 1) && <b className="orbit">Orbit</b>}
      </div>)}
    </div>
  </>;
}

function Flow() {
  const [ran, setRan] = useState(false);
  return <>
    <div className="row"><strong>Lead routing</strong><button onClick={() => setRan(!ran)}>{ran ? "Reset" : "Run simulation"}</button></div>
    <ol aria-live="polite">{["Receive enquiry","Assign sales owner","Schedule follow-up"].map((label,i) =>
      <li key={label} style={{ animationDelay: i * 220 + "ms" }} className={ran ? "done" : ""}>
        {ran ? <Check aria-hidden="true"/> : i+1} {label} <span>{ran ? "Complete" : "Waiting"}</span>
      </li>)}</ol>
  </>;
}

function Demo({active, choose}) {
  return <div className="device" id="demo" tabIndex="-1">
    <div className="screen">
      <div className="row"><strong><Layers size={17}/> Axis</strong><small>Interactive demo · Fictional data</small></div>
      <div className="tabs">{tools.map(({name,icon:Icon},i) =>
        <button key={name} aria-pressed={active === i} onClick={() => choose(i)}><Icon size={15}/>{name}</button>)}</div>
      {active === 0 ? <Report/> : active === 1 ? <Pipeline/> : <Flow/>}
    </div>
    <div className="stand" />
  </div>;
}

function Stack({active, choose}) {
  return <div className="machine">
    <div className="hardware" aria-hidden="true">
      {[2,1,0].map(i => <div key={i} className={'layer plate'+i+(active===i?' powered':'')}>
        <div className="chip">{i===0 ? <Activity/> : i===1 ? <Users/> : <Workflow/>}</div>
      </div>)}
    </div>
    <div className="selector">{tools.map(({name},i)=>
      <button key={name} aria-pressed={i===active} onClick={()=>choose(i)}>0{i+1} / {name}</button>)}</div>
  </div>;
}

export default function Concept({design}) {
  const [active, choose] = useState(0);
  const [desktop, setDesktop] = useState(false);
  const demo = <Demo active={active} choose={choose}/>;
  return <main className={design} id="top">
    <header>
      <a href="#top" className="logo"><i aria-hidden="true"/>ADSSolutions</a>
      <small>Prototype / {design}</small>
      <nav><a href="#solutions">Solutions</a><a href="#demo">Demo <ArrowUpRight size={15}/></a></nav>
    </header>
    <section className="hero">
      <div className="lead">
        <p className="kicker">We Build. We Automate. We Transform.</p>
        <h1>Engineering <span>Digital <em>Excellence.</em></span></h1>
        <div className="summary">
          <p>Premium websites, intelligent business automation, powerful software and actionable data solutions.</p>
          <div className="links">
            <a href="#solutions">Explore Our Solutions <ArrowDown/></a>
            <a href="#demo"><Play/> Experience Live Demos</a>
          </div>
        </div>
      </div>
      {design==="A" && <div className={desktop?"stage desktop":"stage"}>
        {demo}
        <button className="switch" onClick={()=>setDesktop(!desktop)}>View on {desktop?"laptop":"desktop"} ↗</button>
      </div>}
      {design==="B" && <figure><img src={form} alt="Sculptural silver architecture under dramatic light"/>
        <figcaption>01 / Forma &nbsp; — &nbsp; Concept project <span>Digital experience</span></figcaption></figure>}
      {design==="C" && <Stack active={active} choose={choose}/>}
    </section>
    <section id="solutions">
      <small>01 — Solutions</small>
      <h2>{design==="B" ? "Selected capabilities." : design==="A" ? "One workspace. Three perspectives." : "From signal to action."}</h2>
      <div className="showcase">
        <div>{tools.map(({title,copy},i)=><div className="service" key={title}>
          <button aria-expanded={active===i} onClick={()=>choose(i)}>0{i+1} {title} <span>{active===i?"−":"+"}</span></button>
          {active===i && <p>{copy}</p>}
        </div>)}</div>
        {design==="A" ? <a href="#demo">Try {tools[active].name} in Axis <ArrowUpRight/></a> : demo}
      </div>
    </section>
    <footer><small>ADSSolutions / Local prototype {design}</small><a href="#top">Back to top ↑</a></footer>
  </main>;
}

