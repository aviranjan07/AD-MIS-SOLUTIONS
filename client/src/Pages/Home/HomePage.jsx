import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Story, Solutions, Demos, Work } from "../../premium/PremiumExperience";
import {Link} from "react-router-dom";
import {catalog} from "../catalog";
import { Positioning, Industries, Process, Academy, Pricing, Expertise, About, Questions, ServiceDetails } from "./Sections";
import EnquiryForm from "./EnquiryForm";


export default function HomePage({brief,draft,setDraft}) {
  const [mode, select] = useState(0);
  const [interest, setInterest] = useState(brief.topic || "");
  const request = (topic, label) => (
    <a className="request" href="#contact" onClick={() => setInterest(topic)}>
      {label} <ArrowUpRight/>
    </a>
  );

  return <>
    <Story mode={mode} select={select} positioning={<Positioning/>}/>
      <Solutions chapter="04" select={select} renderDetails={(i,name) =>
        <ServiceDetails index={i} action={<><Link className="request" to={"/services/"+catalog[i].id}>Service details</Link> <Link className="request" to={"/project-estimator?service="+catalog[i].id}>Configure</Link> {request(name,"Discuss this service")}</>}/>}/>
      <Demos launch={<Link className="request" to={"/demos/"+["mis","crm","automation"][mode]}>Launch full demo ↗</Link>} chapter="05" mode={mode} select={select}/>
      <Industries/>
      <Work select={select} links={<div className="choices"><Link className="request" to="/portfolio/forma-architecture">Forma case study</Link><Link to="/portfolio">View all projects</Link></div>}/>
      <Process/>
      <Academy action={request("Academy enquiry","Register learning interest")}/>
      <Pricing request={request}/>
      <Expertise/>
      <About/>
      <Questions/>
      <EnquiryForm {...{interest,brief,draft,setDraft}}/>
  </>;
}
