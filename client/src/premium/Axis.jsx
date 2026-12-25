import {useEffect,useState} from "react";
import {ArrowRight,Play,RotateCcw,Check,Inbox,UserCheck,CalendarClock,Bell,ChartNoAxesCombined} from "lucide-react";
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


export default function Axis({mode}){
  const Panel=[Report,Pipeline,Automation][mode];
  return <div className="screen">
    <div className="bar row"><b>Axis / 0{mode+1}</b><span>Demo · Fictional data</span><i/></div>
    <div className="panel" key={mode}><Panel/></div>
  </div>;
}
