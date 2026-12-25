import {track,enabled,consent} from '../services/traffic'
import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import { BrowserRouter, Link, useLocation, useNavigationType, matchPath } from "react-router-dom";
import Navigation from "./Home/Navigation";
import ChatWidget from "../Components/Chatbot/ChatWidget";
import {findService} from "./catalog";
import "../premium/PremiumExperience.css";
import "./Home/HomePage.css";
import "./public.css";

const Lab = lazy(()=>import("./Lab/Lab"));
const Portfolio = lazy(()=>import("./Portfolio/Portfolio"));
const Home = lazy(()=>import("./Home/HomePage"));
const Services = lazy(()=>import("./Services"));
const Pricing = lazy(()=>import("./Pricing"));
const Estimator = lazy(()=>import("./Estimator"));
const home = [Home,document.title,document.querySelector('meta[name="description"]').content];
const pages = {
  "/": home,
  "/services":[Services,"Services","Explore eleven services for building software, automating operations and understanding business data."],
  "/pricing":[Pricing,"Pricing and packages","Compare proposed deliverables, scope exclusions, maintenance and dependencies before requesting a quote."],
  "/project-estimator":[Estimator,"Project Studio","Build a project brief with service requirements, optional features, timeline preferences and support needs."]
};
function Missing(){
  return <section className="folio"><small>404 / Page not found</small><h1>Let's find <em>your way.</em></h1>
    <div className="choices"><Link className="primary" to="/">Home</Link><Link to="/services">Explore services</Link><Link to="/#contact">Project consultation</Link></div></section>;
}

const positions = new Map();
function Content({title,description,children}){
  const {key,hash,pathname,search} = useLocation();
  const lastPath=useRef(null);
  const action = useNavigationType();
  useLayoutEffect(()=>{
    document.title=title===home[1]?title:title+" | ADSolutions";
    document.querySelector('meta[name="description"]').content=description;
    document.querySelector('meta[property="og:title"]').content=document.title;
    document.querySelector('meta[property="og:description"]').content=description;
    const alias={services:"solutions",portfolio:"work",skills:"technology",consult:"contact"};
    const target=document.getElementById(alias[hash.slice(1)]||hash.slice(1));
    const filtering=pathname==="/portfolio" && lastPath.current?.pathname===pathname && lastPath.current.key!==key && !hash;
    lastPath.current={pathname,key};
    const focus=target || document.getElementById("content");
    if(!filtering){
      focus.tabIndex=-1;
      focus.focus({preventScroll:true});
    }
    if(action==="POP" && positions.has(key)) window.scrollTo({top:positions.get(key),behavior:"instant"});
    else if(filtering) positions.set(key,window.scrollY);
    else if(!target && pathname==="/portfolio" && search) document.getElementById("collection")?.scrollIntoView({behavior:"instant"});
    else if(target) target.scrollIntoView({behavior:"instant"});
    else window.scrollTo({top:0,behavior:"instant"});
    const remember=()=>positions.set(key,window.scrollY);
    window.addEventListener("scroll",remember);
    return ()=>window.removeEventListener("scroll",remember);
  },[key,hash,action,title,description,pathname,search]);
  return children;
}

function Layout(){
  const location=useLocation();
  const [measuring,setMeasuring]=useState(enabled)
  useLayoutEffect(()=>{
    track()
    const click=e=>{if(e.target.closest('a[href$="#contact"]'))track('Contact click')}
    document.addEventListener("click",click)
    return ()=>document.removeEventListener("click",click)
  },[location.pathname])
  const path=location.pathname.replace(/\/+$/,"")||"/";
  const service=findService(matchPath("/services/:slug",path)?.params.slug);
  const invalid=path==="/pricing" && (new URLSearchParams(location.search).has("package") || (new URLSearchParams(location.search).has("service")&&!findService(new URLSearchParams(location.search).get("service"))));
  const [Page,title,description]=(!invalid&&pages[path]) || (service ? [Services,service.name,service.description] :
    [Missing,"Page not found","Return to ADSolutions, browse services or request a project consultation."]);
  const [brief,setBrief]=useState({});
  const [studio,setStudio]=useState(null);
  const [draft,setDraft]=useState({});
  function prepare(event,topic,details="",budget="",full=""){
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const previous=draft;
    if(previous.project_details && previous.project_details!==details &&
      !window.confirm("Replace your existing project details with this new request? Cancel to keep your draft.")){
      event.preventDefault();
      return;
    }
    setDraft({...previous,service:topic,project_details:details,budget});
    setBrief({topic,details,budget,full});
  }
  return <>
    <a className="skip" href="#content">Skip to content</a>
    <Navigation path={path} key={path}/>
    <main id="content" tabIndex={-1}>
      <Suspense fallback={<div className="folio" role="status">Loading…</div>}>
        {path==="/demos" || path.startsWith("/demos/") ?
          <Lab key={path} {...{path,Content,Missing,prepare,studio,setStudio}}/> :
        path==="/portfolio" || path.startsWith("/portfolio/") ?
          <Portfolio key={path} path={path} Content={Content} Missing={Missing} prepare={prepare} setStudio={setStudio} studio={studio}/> :
        <Content title={title} description={description}>
          <Page key={path+location.search} {...{service,brief,prepare,studio,setStudio,draft,setDraft}}/>
        </Content>}
      </Suspense>
    </main>
    <footer className="studio-footer">
      <div><Link className="brand" to="/"><i aria-hidden="true"/>ADS<span>Solutions</span></Link><p>Build. Automate. Analyze. Teach.</p></div>
      <div><Link to="/services">Services</Link><Link to="/portfolio">Work</Link><Link to="/demos">Live demos</Link><a href="/academy">Academy</a><a href="/client">Client portal</a><a href="/login">Sign in</a>
        <button type="button" style={{background:"none",border:0,color:"inherit",cursor:"pointer",textAlign:"left"}} onClick={()=>{
          if(!confirm(measuring?"Erase this browser’s local analytics and stop measuring?":"Store page categories, device type, traffic category and actions on this browser only for up to 90 days? No form or chat content is captured."))return
          try{consent(!measuring);setMeasuring(!measuring);if(!measuring)track()}catch{alert("Storage unavailable")}
        }}>{measuring?"Clear local analytics":"Enable local analytics"}</button>
        <Link to="/pricing">Pricing</Link><Link to="/project-estimator">Project Studio</Link>
        <Link to="/#contact">Consultation</Link><a href="#content">Back to top ↑</a></div>
      <small>© {new Date().getFullYear()} ADSolutions</small>
    </footer>
    <ChatWidget />
  </>;
}
export default function Public(){
  return <BrowserRouter><Layout/></BrowserRouter>;
}
