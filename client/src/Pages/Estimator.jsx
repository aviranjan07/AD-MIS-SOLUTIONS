import {useRef,useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {Code2,Workflow,ChartColumn,Compass} from "lucide-react";
import {catalog,findService} from "./catalog";
import {initial,available,prompts,selectServices,summarize} from "./brief";

const icons={Build:Code2,Automate:Workflow,Analyze:ChartColumn,Grow:Compass};
const steps=["Choose solutions","Describe your requirements","Features and complexity","Timing and support","Review your brief"];
const toggle=(list,v)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];

export default function Estimator({studio,setStudio,prepare}){
  const [params]=useSearchParams();
  const id=params.get("service");
  const [draft,setDraft]=useState(()=>studio && findService(id) && !studio.ids.includes(id)?
    selectServices({...studio,step:0},[...studio.ids,id]):studio||initial(id));
  const [message,announce]=useState("");
  const [error,alertUser]=useState("");
  const heading=useRef(null);
  const {step,ids,answers,extras}=draft;
  const summary=summarize(draft);
  function update(next){
    const value={...draft,...next};
    setStudio(value);
    setDraft(value);
    alertUser("");
    announce("");
    if(value.step!==step || !value.ids.length && next.step===0) requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:"start"});
    });
  }
  function go(target){
    if(target>0 && !ids.length) return alertUser("Choose at least one solution to continue.");
    if(target===4 && draft.budget && !/^\d{1,12}$/.test(draft.budget))return alertUser("Enter a whole amount in rupees, up to 12 digits, or leave it blank.");
    update({step:target});
  }
  async function copy(){
    try{await navigator.clipboard.writeText(summary.full);announce("Project brief copied.")}
    catch{announce("Select the brief text above and copy it manually.")}
  }
  function select(key,label,options){
    return <label>{label}<select value={draft[key]} onChange={e=>update({[key]:e.target.value})}>
      {options.map(x=><option key={x}>{x}</option>)}</select></label>;
  }
  const reset=()=>{if(window.confirm("Clear this project configuration?"))update(initial())};
  return <div className="folio project-studio">
    <div role="navigation" aria-label="Breadcrumb"><Link to="/">Home</Link> / Project Studio</div><h1>Build your <em>next solution.</em></h1>
    <div className="progress-track" aria-label="Project progress">{steps.map((name,i)=>
      <button key={name} aria-label={name} disabled={i>step} aria-current={i===step?"step":undefined} onClick={()=>go(i)}>0{i+1} <span>{name}</span></button>)}</div>
    <div className="configure">
      <div>
        <h2 tabIndex="-1" ref={heading}>Step {step+1} of 5 · {steps[step]}</h2>
        {step===0&&<>
          {id!==null && !findService(id)&&<p role="status">Unknown service. Choose from the list below.</p>}
          {catalog.map(item=>{
            const Icon=icons[item.category];
            return <label className="pick" key={item.id}>
              <input type="checkbox" checked={ids.includes(item.id)} onChange={()=>update(selectServices(draft,toggle(ids,item.id)))}/>
              <Icon/><span>{item.name}<span>{item.description}</span></span>
            </label>;
          })}
        </>}
        {step===1&&<>
          <p>Leave a question blank if you’re not sure. Keep passwords, keys and private records out of this brief.</p>
          {ids.map(service=><fieldset key={service}><legend>{findService(service).name}</legend>
            {prompts([service]).map(({key,label})=><label key={key}>{label}
              <input placeholder="Not sure" maxLength={300} value={answers[key]||""} onChange={e=>update({answers:{...answers,[key]:e.target.value}})}/>
            </label>)}</fieldset>)}
          <label>Additional requirements<textarea rows={5} maxLength={12000} value={draft.additional} onChange={e=>update({additional:e.target.value})}/></label>
        </>}
        {step===2&&<>
          <p>Optional requests are subject to scope review.</p>
          {available(ids).map(x=><label key={x} className="pick"><input type="checkbox" checked={extras.includes(x)} onChange={()=>update({extras:toggle(extras,x)})}/>{x}</label>)}
          {select("complexity","Complexity",["Standard requirements","Advanced requirements","Complex custom solution","Not sure"])}
        </>}
        {step===3&&<>
          <p>These are preferences. Delivery dates and pricing require review.</p>
          {select("timeline","Preferred timeline",["Flexible","Within one month","Within three months","Urgent","Not sure"])}
          <label>Approximate customer budget in INR (optional)<input inputMode="numeric" placeholder="Prefer to discuss" value={draft.budget} onChange={e=>update({budget:e.target.value})}/></label>
          {select("support","Support",["Project handover","Training","Ongoing maintenance","Discuss support requirements"])}
        </>}
        {step===4&&<>
          <p>Final quotation will be prepared after reviewing your requirements.</p>
          {summary.long&&<p role="alert">Your full brief exceeds the enquiry allowance. Copy it now. Only the scope overview will transfer for review.</p>}
          <pre>{summary.full}</pre>
          <button className="request" onClick={copy}>Copy project brief</button><p role="status">{message}</p>
        </>}
        <p role="alert">{error}</p>
        <div className="choices">
          {step>0&&<button onClick={()=>go(step-1)}>Back</button>}
          {step<4?<button className="primary" onClick={()=>go(step+1)}>Continue →</button>:
            <Link className="primary" to="/#contact" onClick={e=>prepare(e,summary.topic,summary.details,summary.amount,summary.long?summary.full:"")}>Continue to consultation →</Link>}
          <button onClick={reset}>Reset project</button>
        </div>
      </div>
      <aside><small>Live scope / {ids.length} selected</small><pre>{summary.outline}</pre>
        <p>{Object.values(answers).filter(x=>x.trim()).length} answers recorded</p>
        {steps.slice(0,step).map((name,i)=><button key={name} onClick={()=>go(i)}>Edit · {name}</button>)}
      </aside>
    </div>
  </div>;
}
