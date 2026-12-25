import {track} from '../../services/traffic'
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { submitEnquiry } from "../../services/api";

const services = ["Google Sheets Automation", "Excel MIS Reporting", "Power BI Dashboard",
  "Web Development", "CRM & Business Automation", "Inventory Management System", "Academy enquiry", "Other"];
const budgets = ["Under ₹5,000", "₹5,000 - ₹15,000", "₹15,000 - ₹50,000",
  "₹50,000+", "International / Custom", "Not decided"];
const fields = [
  ["full_name","Full name","text",100,"name",true],
  ["email","Email address","email",254,"email",true],
  ["company_name","Company name","text",150,"organization"],
  ["phone","Phone number","tel",30,"tel"]
];

export default function EnquiryForm({interest,brief,draft,setDraft}) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  
  const [choice, setChoice] = useState(draft.service && draft.service!==brief.topic ? draft.service : null);
  const service = choice ?? interest;
  const topics = [...new Set([interest,choice,...services].filter(Boolean))];

  function edit(event) {
    setDraft(Object.fromEntries(new FormData(event.currentTarget)));
    event.target.setCustomValidity("");
    setError("");
    setSent("");
  }

  async function submit(event) {
    event.preventDefault();
    if (lock.current || (sent && sent === service)) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    for (const [key,value] of Object.entries(data)) {
      data[key] = value.trim();
      const input = form.elements.namedItem(key);
      if (input.required && !data[key]) input.setCustomValidity("Please enter a value.");
      if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data[key]))
        input.setCustomValidity("Enter an email address including a domain, such as name@example.com.");
      if (!input.reportValidity()) return;
    }
    if (new TextEncoder().encode(JSON.stringify(data)).length > 10240) {
      setError("This request exceeds 10 KB. Please shorten the project details.");
      return;
    }

    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await submitEnquiry(data);
      track("Enquiry");
      setSent(data.service);
    } catch (err) {
      setError(err.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <section id="contact" className="section columns">
    <div><small>Project consultation</small><h2>What would you <em>simplify?</em></h2>
      <p>Describe a task, a report or a website you have in mind. Please leave out passwords and private customer records.</p>
    </div>
    <form onSubmit={submit} onChange={edit} onInvalid={event=>setError(event.target.validationMessage)}>
      {brief.details && <p>Review and edit the prefilled request before sending.</p>}
      {brief.full && <details open><summary>Shortened for the form. Review the full brief here.</summary><textarea aria-label="Full project brief" readOnly value={brief.full} rows={8} onFocus={e=>e.target.select()}/></details>}
      <p>Fields marked * are required.</p>
      <fieldset disabled={busy} aria-busy={busy}>
        <legend>Enquiry details</legend>
        {fields.map(([name,label,type,maxLength,autoComplete,required])=>
          <label key={name}>{label}{required && " *"}
            <input defaultValue={draft[name]} name={name} type={type} maxLength={maxLength} autoComplete={autoComplete} required={required}/>
          </label>)}
        <label>Service required *
          <select required name="service" value={service} onChange={event=>setChoice(event.target.value)}>
            <option value="">Select a service</option>
            {topics.map(topic=><option key={topic}>{topic}</option>)}
          </select>
        </label>
        <label>Estimated budget
          <select name="budget" defaultValue={draft.budget}>
            {draft.budget && !budgets.includes(draft.budget) && <option>{draft.budget}</option>}<option value="">Select a budget</option>
            {budgets.map(option=><option key={option}>{option}</option>)}
          </select>
        </label>
        <label className="wide">Project details *
          <textarea defaultValue={draft.project_details} name="project_details" rows={5} required maxLength={5000}/>
        </label>
        <button className="primary wide" disabled={busy || sent===service && !!sent} type="submit">
          {busy ? "Sending..." : sent===service && sent ? "Enquiry sent" : "Submit Enquiry"} <ArrowUpRight/>
        </button>
      </fieldset>
      <p role="alert">{error}</p>
      <p role="status">{busy ? "Sending your enquiry..." : sent && sent === service && "Thank you. We received your enquiry for " + sent + "."}</p>
    </form>
  </section>;
}
