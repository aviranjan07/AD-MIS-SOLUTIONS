import forma from "../../form.jpg";

const samples = {
  "forma-architecture":["Atelier 01","Courtyard","Concrete","Daylight"],
  "maison-commerce":["Studio objects","Pendant 01","Linen","Brass"],
  "axis-mis":["Sales overview","Revenue","Orders","Margin"],
  "axis-crm":["Pipeline","New","Contacted","Proposal"],
  "axis-inventory":["Stock ledger","Opening 42","In +12","Out -20"],
  "axis-automation":["Lead routing","Received","Assigned","Scheduled"],
  "axis-workforce":["Shift coverage","Team A","Team B","Leave"],
  "axis-dispatch":["Dispatch desk","Packed","In transit","Delivered"],
  "axis-finance":["Aging report","Current","30 days","60 days"],
  "excel-intelligence":["Sales pivot","North","East","West"],
  "sheets-automation":["Report queue","Submitted","Validated","Queued"],
  "executive-intelligence":["KPI review","Sales","Stock","Demand"]
};

// Only static catalog strings enter these standalone illustrations.
function draw(slug,title,mobile,steps){
  const [heading,...metrics]=samples[slug];
  const labels=mobile?steps:metrics;
  const w=mobile?420:960;
  const accent=slug.includes("axis")?"#c7ff45":"#dfc49d";
  const shop=slug==="maison-commerce";
  const bars=Array.from({length:mobile?9:22},(_,i)=>{
    const h=38+Math.round(135*Math.abs(Math.sin(i*.76+title.length)));
    return '<rect x="'+(42+i*39)+'" y="'+(405-h)+'" width="27" height="'+h+'" rx="5" fill="'+(i%4===0?accent:"#50565b")+'"/>';
  }).join("");
  const lamp='<path stroke="#474139" stroke-width="3" d="M0 0V145"/><path fill="#b18a57" d="M-110 205Q0 38 110 205Z"/><ellipse cy="205" rx="110" ry="13" fill="#fff4cd"/>';
  const art=shop?'<g transform="translate('+(w/2)+' 160)">'+lamp+'</g>':
    slug==="forma-architecture"?'<path fill="#c8b89a" d="M40 410V190H380V410H320V310A110 110 0 0 0 100 310V410Z"/>':
    slug==="axis-mis"||slug==="axis-finance"?'<path d="M45 385Q90 265 175 312T360 222'+(mobile?'':'T560 282T910 185')+'" stroke="'+accent+'" fill="none" stroke-width="6"/>':
    slug==="axis-crm"||slug==="axis-automation"||slug==="sheets-automation"?labels.map((_,i)=>'<circle cx="'+(w/6+i*w/3)+'" cy="287" r="42" fill="'+(i===2?"#555":accent)+'"/><text x="'+(w/6+i*w/3)+'" y="298" font-size="32" text-anchor="middle" fill="#111">0'+(i+1)+'</text>').join(""):bars;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${mobile?730:550}" width="${w}" height="${mobile?730:550}">
  <rect width="100%" height="100%" fill="${shop?"#eae3d5":"#171a1e"}"/>
  <g font-family="Arial,sans-serif" fill="${shop?"#28221a":"#f2f2f0"}">
  <text x="38" y="52" font-size="18" letter-spacing="2">${title.toUpperCase()}</text>
  <text x="38" y="130" font-family="Georgia,serif" font-size="${mobile?36:51}">${heading}</text>
  ${art}
  ${labels.map((s,i)=>`<g transform="translate(${mobile?38:38+i*300} ${mobile?448+i*86:454})">
  <path d="M0 0H${mobile?340:270}" stroke="#888"/><text y="48" font-size="21">0${i+1}   /   ${s}</text></g>`).join("")}
  </g></svg>`;
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
export function visuals(slug,title,steps){
  if(!samples[slug])return [];
  return [false,true].map(mobile=>{
    const original=!mobile&&slug==="forma-architecture";
    const device=mobile?"Mobile":"Desktop";
    return {device,src:original?forma:draw(slug,title,mobile,steps),
      caption:device+" concept · "+(mobile?steps.join(" / "):samples[slug][0]),
      alt:original?"Forma architectural website presentation":title+" illustrative "+device.toLowerCase()+" view of "+(mobile?steps:samples[slug]).join(", ")};
  });
}
