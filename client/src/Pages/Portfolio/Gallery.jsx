import {useLayoutEffect,useRef,useState} from "react";

function Preview({item}){
  const [failed,setFailed]=useState(false);
  return failed||!item?.src?<p role="status">Preview unavailable. {item?.alt}</p>:
    <img src={item.src} alt={item.alt} onError={()=>setFailed(true)}/>;
}

export default function Gallery({items}){
  const [index,choose]=useState(0);
  const [open,setOpen]=useState(false);
  const dialog=useRef(null);
  const trigger=useRef(null);
  useLayoutEffect(()=>{
    if(!open)return;
    const node=dialog.current;
    const button=trigger.current;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    node.showModal();
    return ()=>{
      node.close();
      document.body.style.overflow=previous;
      button?.focus({preventScroll:true});
    };
  },[open]);
  if(!items?.length)return <p>Preview unavailable.</p>;
  const item=items[index];
  const move=n=>choose((index+n+items.length)%items.length);
  function keys(e){
    if(e.key==="ArrowLeft")move(-1);
    if(e.key==="ArrowRight")move(1);
  }
  const controls=<div className="choices">
    {items.length>1&&<button onClick={()=>move(-1)}>← Previous</button>}
    <span aria-live="polite">{index+1} / {items.length} · {item.caption}</span>
    {items.length>1&&<button onClick={()=>move(1)}>Next →</button>}
  </div>;
  return <section className="pf-gallery" onKeyDown={keys}>
    <small>Illustrative interface · Fictional data</small><h2>Device <em>studies.</em></h2>
    <div className="choices">{items.map((g,i)=><button key={g.device} aria-pressed={i===index} onClick={()=>choose(i)}>
      <img loading="lazy" width="44" height="36" src={g.src} alt=""/>{g.device}</button>)}</div>
    <button ref={trigger} className="pf-stage" aria-label="Expand preview" onClick={()=>setOpen(true)}>
      <Preview key={index} item={item}/><span>Full screen ↗</span></button>
    {controls}
    {open&&<dialog ref={dialog} aria-label="Project gallery" onCancel={e=>{e.preventDefault();setOpen(false)}}>
      <button onClick={()=>setOpen(false)}>Close ×</button>
      <div className="pf-stage"><Preview key={index} item={item}/></div>{controls}
    </dialog>}
  </section>;
}
