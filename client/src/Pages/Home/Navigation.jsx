import {useEffect,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {ArrowUpRight,Menu,X} from "lucide-react";

const items={"/":"Home","/services":"Services","/pricing":"Pricing","/portfolio":"Work","/demos":"Live Demos","/#academy":"Academy","/#about":"About","/project-estimator":"Start a Project"};
const aliases={services:"solutions",portfolio:"work",skills:"technology",consult:"contact"};

export default function Navigation({path}){
  const [open,setOpen]=useState(false);
  const [current,setCurrent]=useState("/");
  const [compact,setCompact]=useState(false);
  const toggle=useRef(null);
  useEffect(()=>{
    function update(){
      setCompact(window.scrollY>36);
      if(path==="/"){
        const section=[...document.querySelectorAll("main section")].filter(el=>items["/#"+el.id] && el.getBoundingClientRect().top<=155).at(-1);
        setCurrent(section?"/#"+section.id:"/");
      }
    }
    function jump(){
      const id=aliases[location.hash.slice(1)];
      if(typeof id==="string") document.getElementById(id)?.scrollIntoView();
    }
    const outside=e=>{if(!e.target.closest(".site-nav"))setOpen(false)};
    window.addEventListener("scroll",update,{passive:true});
    window.addEventListener("hashchange",jump);
    document.addEventListener("pointerdown",outside);
    update();
    return ()=>{
      window.removeEventListener("scroll",update);
      window.removeEventListener("hashchange",jump);
      document.removeEventListener("pointerdown",outside);
    };
  },[path]);
  const active=path==="/"?current:path.startsWith("/services/")?"/services":path.startsWith("/portfolio/")?"/portfolio":path.startsWith("/demos/")?"/demos":path;
  return <header className={"site-nav"+(compact?" compact":"")}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}
    onKeyDown={e=>{if(open&&e.key==="Escape"){setOpen(false);toggle.current.focus()}}}>
    <Link className="brand" to="/" onClick={()=>setOpen(false)}><i aria-hidden="true"/>ADS<span>Solutions</span></Link>
    <button className="toggle" ref={toggle} aria-label="Toggle navigation" aria-expanded={open} aria-controls="links" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    <nav aria-label="Main" id="links" className={open?"open":""}>
      {Object.entries(items).map(([to,label])=><Link key={to} to={to} aria-current={active===to?"location":undefined}
        className={to==="/project-estimator"?"project":undefined} onClick={()=>setOpen(false)}>{label}{to==="/project-estimator"&&<ArrowUpRight/>}</Link>)}
    </nav>
  </header>;
}
