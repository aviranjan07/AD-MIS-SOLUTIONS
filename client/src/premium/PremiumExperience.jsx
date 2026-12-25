import { useState, useEffect, useRef } from "react";
import { ArrowUpRight, ArrowDown, ArrowRight, Menu, X, Play, ChartNoAxesCombined, Workflow, Users, Cpu } from "lucide-react";
import image from "../form.jpg";
import Axis from "./Axis";
import Product from "./Product";
import "./PremiumExperience.css";

const modes = [
  ["Analyze", ChartNoAxesCombined, "Compare revenue, orders and margin across reporting periods."],
  ["Manage", Users, "Move enquiries through your pipeline and keep follow-ups visible."],
  ["Automate", Workflow, "Trace an enquiry from intake to owner assignment and reporting."],
];
import { catalog } from "../Pages/catalog";

export function Brand() {
  return <a className="brand" href="#home"><i aria-hidden="true"/>ADS<span>Solutions</span></a>;
}

function Header() {
  const toggle = useRef(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 36);
    update();
    window.addEventListener("scroll",update);
    return () => window.removeEventListener("scroll",update);
  }, []);
  return <header className={scrolled ? "compact" : ""}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setOpen(false)}}
    onKeyDown={e=>{if(open && e.key==="Escape"){setOpen(false);toggle.current.focus()}}}
    onClick={e=>{if(e.target.closest("a")) setOpen(false)}}>
    <Brand/>
    <button className="toggle" ref={toggle} aria-label="Navigation" aria-controls="links" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    <nav id="links" className={open?"open":""}>
      <a href="#solutions">Solutions</a><a href="#work">Work</a><a href="#demo">Live Demos</a><a href="#about">About</a>
      <a className="project" href="#consult">Start a Project <ArrowUpRight/></a>
    </nav>
  </header>;
}


function Selectors({mode,select}){
  return <div className="layers">{modes.map(([name,Icon],i)=>
    <button key={name} aria-pressed={mode===i} onClick={()=>select(i)}><Icon/> {name}</button>)}</div>;
}

export function Story({mode,select,positioning}){
  const detail=[
    "Connect Excel and Google Sheets to MIS reports and Power BI dashboards. Compare performance before the next planning meeting.",
    "Track enquiries, follow-ups and stock in a single operating view so sales can promise realistic delivery dates.",
    "Use Apps Script to route requests, schedule reports and notify the right people as work moves forward."
  ];
  return (
      <div className="story">
        <section id="home" className="chapter">
          <div className="intro">
            <small>Business technology studio</small>
            <h1>Engineering<br/>Digital <em>Excellence.</em></h1>
            <p>We build intelligent software, automate businesses and transform data into decisions.</p>
            <div className="actions"><a className="primary" href="#solutions">Explore Solutions <ArrowDown/></a><a href="#demo"><Play/> Experience Live Demos</a></div>
          </div>
        </section>
        <Product mode={mode}/>
        <section className="chapter" id="intelligence">
          {positioning || <div><small>02 / Intelligence &middot; Fictional report</small>
          <h2>Read the week<br/><em>in a glance.</em></h2>
          <p>Revenue rose from &#8377;22,000 on Monday to &#8377;64,000 on Sunday. Check order volume and margin alongside sales before adjusting your next forecast.</p>
          <div className="numbers"><strong>144<span>Orders</span></strong><strong>24.2%<span>Gross margin</span></strong></div>
          <a href="#demo" onClick={()=>select(0)}>Open the report <ArrowUpRight/></a></div>}
        </section>
        <section className="chapter" id="ecosystem">
          <div><small>03 / The ecosystem</small>
          <h2>One platform.<br/><em>Three layers.</em></h2>
          <Selectors mode={mode} select={select}/>
          <p aria-live="polite">{detail[mode]}</p>
          <a href="#demo">Try {modes[mode][0]} <ArrowUpRight/></a></div>
        </section>
      </div>
  );
}

export function Demos({mode,select,launch,chapter="04"}){
  return (
      <section className="section split" id="demo">
        <div><small>{chapter} / Interactive experience</small>
        <h2>Meet <em>Axis.</em></h2>
        <p>Explore a fictional business from first enquiry to final report. Nothing leaves this browser.</p>
        <Selectors mode={mode} select={select}/>
        <p className="explain" aria-live="polite">{modes[mode][2]}</p>{launch}</div>
        <Axis mode={mode}/>
      </section>
  );
}

export function Solutions({select,renderDetails,chapter="05"}){
  const [service,setService]=useState(0);
  const {name,description:copy,demo:index}=catalog[service];
  return (
      <section id="solutions" className="section">
        <small>{chapter} / Possibilities</small>
        <h2>Built around <em>your business.</em></h2>
        <div className="split">
          <div className="list">{catalog.map(({name:title},i)=><button key={title} aria-pressed={i===service} onClick={()=>setService(i)}><span>{String(i+1).padStart(2,"0")}</span>{title}<ArrowRight/></button>)}</div>
          <div className="detail" aria-live="polite">
            <Cpu/><h3>{name}</h3><p>{copy}</p>{renderDetails?.(service,name)}
            <a href="#demo" onClick={()=>select(index)}>Explore Axis / {modes[index][0]} <ArrowUpRight/></a>
          </div>
        </div>
      </section>
  );
}

export function Work({select,links}){
  return (
      <section id="work" className="section">
        <small>Selected work · Concept project</small>
        <h2>Forma <em>Architecture</em></h2>
        <img src={image} width="1942" height="809" loading="lazy" alt="Curving silver architectural facade with a figure in red"/>
        <div className="brief">
          <div><small>Web design / CRM</small><h3>From portfolio to project brief.</h3></div>
          <div><p>Visitors can admire a building yet struggle to explain what they want. This concept pairs a searchable project archive with a guided brief that sends design preferences to a sales pipeline.</p>
          <p>Proposed stack · React, SVG, JavaScript</p>
          <a href="#demo" onClick={()=>select(1)}>Try the concept pipeline <ArrowUpRight/></a>{links}</div>
        </div>
      </section>
  );
}

export default function PremiumExperience(){
  const [mode,select]=useState(0);
  return <>
    <Header/>
    <main>
      <Story mode={mode} select={select}/>
      <Demos mode={mode} select={select}/>
      <Solutions select={select}/>
      <Work select={select}/>
      <section id="about" className="section brief">
        <div><small>About ADSSolutions</small><h2>Build. Automate.<br/><em>Analyze. Teach.</em></h2></div>
        <p>We connect the website your customers see with the systems your team uses every day. We map the work, build the tools and teach your team how to use them.</p>
      </section>
      <section id="consult" className="section">
        <small>Consultation</small><h2>What would you <em>simplify?</em></h2>
        <a className="primary" href="/#contact">Open website enquiry form <ArrowUpRight/></a>
      </section>
    </main>
    <footer><Brand/><small>Build. Automate. Analyze. Teach.</small><a href="#solutions">Services</a><a href="#consult">Consultation</a><a href="#home">Back to top ↑</a></footer>
  </>;
}
