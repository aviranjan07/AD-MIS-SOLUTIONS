import { useEffect, useRef } from "react";
import poster from "./product.webp";

const clamp = value => Math.min(1,Math.max(0,value));
const ease = x => x*x*(3-2*x);

export default function Product({mode}) {
  const ref = useRef(null);
  const invalidate = useRef(null);
  useEffect(()=>{ invalidate.current?.(mode); },[mode]);
  useEffect(()=>{
    const canvas=ref.current;
    const story=canvas.closest(".story");
    const media=matchMedia("(min-width: 901px) and (prefers-reduced-motion: no-preference)");
    if(navigator.connection?.saveData || navigator.deviceMemory<4 || navigator.hardwareConcurrency<4) return;
    let scene,frame,visible=false,disposed=false,generation=0,pointer=0,current=0;
    const resize=new ResizeObserver(request);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()});
    function draw(){
      frame=0;
      if(!scene || !visible || document.hidden) return;
      const scale=Math.min(devicePixelRatio,1.6,1500/canvas.clientWidth);
      const width=Math.round(canvas.clientWidth*scale);
      if(!width)return;
      if(canvas.width!==width){canvas.width=width; canvas.height=Math.round(width*6/7)}
      const progress=-story.getBoundingClientRect().top/story.firstElementChild.offsetHeight;
      const near=ease(clamp(progress));
      const open=ease(clamp(progress-1));
      scene.draw(current,-.49+.49*near+.40*open+pointer,.31-.16*near+.19*open,.84+.19*near-.64*open,.275*open);
      canvas.dataset.ready="true";
      canvas.style.transform="scale("+(1+.17*near-.23*open)+")";
    }
    function request(){if(!frame && scene && visible && !document.hidden)frame=requestAnimationFrame(draw)}
    function aim(event){pointer=event.type==="pointerleave"?0:(event.clientX/innerWidth-.75)*.28;request()}
    function drop(){
      generation++;
      cancelAnimationFrame(frame);frame=0;
      delete canvas.dataset.ready;
      scene?.dispose();scene=null;
    }
    function configure(){
      drop();
      if(!media.matches)return;
      const ticket=generation;
      import("./studio.js").then(({setup})=>{
        if(disposed || ticket!==generation)return;
        scene=setup(canvas);request();
      }).catch(()=>{if(ticket===generation)drop()});
    }
    function lost(event){event.preventDefault();drop()}
    invalidate.current=value=>{current=value;request()};
    const events=[[window,"pagehide",drop],[window,"pageshow",configure],[media,"change",configure],[window,"scroll",request],[document,"visibilitychange",request],
      [canvas,"webglcontextlost",lost],[canvas,"webglcontextrestored",configure],
      [canvas,"pointermove",aim],[canvas,"pointerleave",aim]];
    events.forEach(([target,type,fn])=>target.addEventListener(type,fn,{passive:type==="scroll"}));
    resize.observe(canvas);observer.observe(canvas);configure();
    return ()=>{
      disposed=true;invalidate.current=null;drop();
      resize.disconnect();observer.disconnect();
      events.forEach(([target,type,fn])=>target.removeEventListener(type,fn));
    };
  },[]);
  return <figure aria-hidden="true">
    <canvas ref={ref} width="1120" height="960"/>
    <img src={poster} alt="" width="1120" height="960" fetchPriority="high"/>
    <figcaption>Axis / Fictional software demo</figcaption>
  </figure>;
}
