import { useState, useEffect, useRef } from "react";
import { ArrowUpRight, ArrowDown, ArrowRight, Menu, X, Play, RotateCcw, ChartNoAxesCombined, Workflow, Users, Check, Layers, Cpu, Bell, Inbox, CalendarClock, UserCheck } from "lucide-react";
import image from "./form.jpg";
import "./Hybrid.css";

const modes = [
  ["Analyze", ChartNoAxesCombined, "Compare revenue, orders and margin across reporting periods."],
  ["Manage", Users, "Move enquiries through your pipeline and keep follow-ups visible."],
  ["Automate", Workflow, "Trace an enquiry from intake to owner assignment and reporting."],
];
const services = [
  ["Website & software development","Turn a visitor’s first enquiry into a trackable request with a connected website and custom software.",1],
  ["Business process automation","Route requests to the right owner without forwarding messages by hand.",2],
  ["MIS & data analytics","See changes in revenue and margin in one daily management report.",0],
  ["CRM & inventory systems","Check stock alongside the sales pipeline before promising a delivery date.",1],
  ["Excel & Google Sheets automation","Consolidate team spreadsheets and flag missing entries before close of business.",2],
  ["Power BI dashboards","Compare performance across products and regions to find where margin is slipping.",0],
  ["Digital business solutions","Replace scattered forms and inboxes with one shared record for each customer request.",1],
  ["Technology consulting","Map bottlenecks and prioritize improvements by cost, risk and time saved.",2],
];

function Brand() {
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

const periods = [
  ["7 days",["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],[22,38,26,55,36,47,64],144,"24.2%"],
  ["6 months",["Jan","Feb","Mar","Apr","May","Jun"],[540,360,620,490,780,930],1860,"29.5%"]
];

function Report() {
  const [period, change] = useState(0);
  const [,labels,values,orders,margin] = periods[period];
  const revenue = values.reduce((sum,v)=>sum+v,0)*1000;
  const peak = Math.max(...values);
  const points = values.map((v,i)=>[10+i*580/(values.length-1),128-v/peak*112]);
  const line = points.slice(1).reduce((path,[x,y],i)=>{
    const [prev,h] = points[i];
    const mid = (x+prev)/2;
    return path + ' C'+mid+' '+h+' '+mid+' '+y+' '+x+' '+y;
  },'M'+points[0].join(' '));
  return <>
    <div className="row"><strong>Sales overview</strong><div className="period">{periods.map(([name],i)=><button key={name} aria-pressed={period===i} onClick={()=>change(i)}>{name}</button>)}</div></div>
    <div className="metrics" aria-live="polite">
      <span>Revenue<b>₹{revenue.toLocaleString("en-IN")}</b></span>
      <span>Orders<b>{orders.toLocaleString("en-IN")}</b></span>
      <span>Gross margin<b>{margin}</b></span>
    </div>
    <div className="caption">Revenue · ₹ thousands</div>
    <svg className="chart" key={period} viewBox="0 0 600 135" preserveAspectRatio="none" role="img" aria-label={labels.map((day,i)=>day+" ₹"+values[i]+" thousand").join(", ")}>
      <defs><linearGradient id="fill" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".45"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/></linearGradient></defs>
      <path d={line+" V135 H10 Z"} fill="url(#fill)"/>
      <path d={line} stroke="currentColor" strokeWidth="3" fill="none"/>
      {points.map(([x,y],i)=><circle key={x} cx={x} cy={y} r="4" fill="currentColor"><title>{labels[i]}: ₹{values[i]}k</title></circle>)}
    </svg>
    <div className="row labels">{labels.map((label,i)=><span key={label}>{label}<b>{values[i]}</b></span>)}</div>
  </>;
}

function Pipeline() {
  const [stage, move] = useState(0);
  return <>
    <div className="row"><strong>Sales pipeline</strong><button onClick={()=>move(0)}><RotateCcw/> Reset</button></div>
    <div className="pipeline" aria-live="polite">
      {["Enquiries","Discovery","Proposal"].map((name,i)=><div key={name}>{name}
        {i===stage && <p className="lead">Orbit<small>{["Due today","Tomorrow","Friday"][i]}</small></p>}
        <p>{["Opal","Cove","Finch"][i]}<small>{["Tomorrow","Friday","Today"][i]}</small></p>
      </div>)}
    </div>
    <button className="run" disabled={stage===2} onClick={()=>move(stage+1)}>{stage===2?"Orbit at proposal":"Advance Orbit"} <ArrowRight/></button>
  </>;
}

const steps = [[Inbox,"Receive enquiry"],[UserCheck,"Assign owner"],[CalendarClock,"Schedule follow-up"],[Bell,"Simulate notification"],[ChartNoAxesCombined,"Update dashboard"]];
function Automation() {
  const [count,setCount] = useState(0);
  const [running,setRunning] = useState(false);
  useEffect(()=>{
    if(!running || count===steps.length) return;
    const timer=setTimeout(()=>setCount(count+1),480);
    return ()=>clearTimeout(timer);
  },[count,running]);
  return <>
    <div className="row"><strong>Lead routing</strong><button onClick={()=>{setRunning(false);setCount(0)}}><RotateCcw/> Reset</button></div>
    <div aria-live="polite">{steps.map(([Icon,text],i)=><div className="step" key={text}><Icon/>{text}<span>{count>i?<><Check/> Done</>:"Pending"}</span></div>)}</div>
    <div className="row"><button className="run" disabled={count===5} onClick={()=>setRunning(!running)}><Play/>{count===5?"Complete":running?"Pause":count?"Resume":"Run simulation"}</button><span>Reported leads: {count===5?1:0}</span></div>
  </>;
}

function Ecosystem({mode,select}) {
  const Panel = [Report,Pipeline,Automation][mode];
  return <section id="demo" aria-label="Interactive software demo" tabIndex="-1">
    <div className="machine">
      <div className="screen">
        <div className="bar row"><b><Layers/> Axis</b><span>Demo · Fictional data</span><i/></div>
        <div className="panel" key={mode}><Panel/></div>
      </div>
      <div className="base" aria-hidden="true"/>
      <div className="stack" aria-hidden="true">{modes.map(([name],i)=><i key={name} className={mode===i?"lit":""}/>)}</div>
    </div>
    <div className="layers">{modes.map(([name,Icon],i)=><button key={name} aria-pressed={mode===i} onClick={()=>select(i)}><Icon/> {name}</button>)}</div>
    <p className="explain" aria-live="polite">{modes[mode][2]}</p>
  </section>;
}

export default function Hybrid() {
  const [mode,select] = useState(0);
  const [service,setService] = useState(0);
  const [name,copy,index] = services[service];
  return <>
    <Header/>
    <main>
      <div id="home">
        <div className="intro">
          <small>Digital technology studio</small>
          <h1>Engineering<br/>Digital<br/><em>Excellence.</em></h1>
          <p>We build intelligent software, automate businesses and transform data into decisions.</p>
          <div className="actions"><a className="primary" href="#solutions">Explore Solutions <ArrowDown/></a><a href="#demo"><Play/> Experience Live Demos</a></div>
        </div>
        <Ecosystem mode={mode} select={select}/>
      </div>
      <section id="solutions" className="section">
        <small>01 / Solutions</small>
        <h2>Built around <em>your business.</em></h2>
        <div className="split">
          <div className="list">{services.map(([title],i)=><button key={title} aria-pressed={i===service} onClick={()=>setService(i)}><span>0{i+1}</span>{title}<ArrowRight/></button>)}</div>
          <div className="detail" key={name} aria-live="polite">
            <Cpu/><h3>{name}</h3><p>{copy}</p>
            <a href="#demo" onClick={()=>select(index)}>Explore Axis / {modes[index][0]} <ArrowUpRight/></a>
          </div>
        </div>
      </section>
      <section id="work" className="section">
        <small>02 / Selected work · Concept project</small>
        <h2>Forma <em>Architecture</em></h2>
        <img src={image} width="1942" height="809" loading="lazy" alt="Curving silver architectural facade with a figure in red"/>
        <div className="brief">
          <div><small>Web design / CRM</small><h3>From portfolio to project brief.</h3></div>
          <div><p>Visitors can admire a building yet struggle to explain what they want. This concept pairs a searchable project archive with a guided brief that sends design preferences to a sales pipeline.</p>
          <p>Proposed stack · React, SVG, JavaScript</p>
          <a href="#demo" onClick={()=>select(1)}>Try the concept pipeline <ArrowUpRight/></a></div>
        </div>
      </section>
      <section id="about" className="section brief">
        <div><small>03 / About ADSSolutions</small><h2>Build. Automate.<br/><em>Analyze. Teach.</em></h2></div>
        <p>We connect the website your customers see with the systems your team uses every day. We map the work, build the tools and teach your team how to use them.</p>
      </section>
      <section id="consult" className="section">
        <small>Consultation</small><h2>What would you <em>simplify?</em></h2>
        <a className="primary" href="/#contact">Open website enquiry form <ArrowUpRight/></a>
      </section>
    </main>
    <footer><Brand/><small>Hybrid / Local preview</small><a href="#home">Back to top ↑</a></footer>
  </>;
}
