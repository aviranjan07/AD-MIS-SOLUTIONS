import { useState } from "react";
import { downloadText } from "../services/sample";
import "./workspace.css";

function iso(d) {
  return d.toISOString().slice(0, 10);
}
function appointment(lead) {
  const date = lead.follow_up_date;
  const start = new Date(lead.follow_up_at || date + "T23:59:59+05:30");
  const stamp = (d) => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const escape = (s) =>
    s
      .replaceAll("\\", "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/[,;]/g, (c) => "\\" + c);
  const schedule = lead.follow_up_at
    ? ["DTSTART:" + stamp(start), "DURATION:PT30M"]
    : ["DTSTART;VALUE=DATE:" + date.replaceAll("-", "")];
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ADSolutions//CRM//EN",
    "BEGIN:VEVENT",
    "UID:" + lead.id + "@adsolutions",
    "DTSTAMP:" + stamp(new Date()),
    ...schedule,
    "SUMMARY:" +
      escape((lead.follow_up_purpose || "Follow-up") + " · " + lead.full_name),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  downloadText("appointment.ics", body, "text/calendar");
}
export default function Calendar({ leads, open, staff }) {
  const [today] = useState(() => iso(new Date(Date.now() + 19800000)));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, select] = useState("");
  const [owner, setOwner] = useState("");
  const [mode, setMode] = useState("Pending");
  const first = new Date(month + "-01T00:00Z");
  const shift = (n) =>
    iso(
      new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, 1)),
    ).slice(0, 7);
  const count = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const rows = leads
    .filter(
      (l) =>
        (!owner ||
          (owner === "none" ? !l.assigned_to : l.assigned_to === owner)) &&
        (mode === "Pending"
          ? ["Overdue", "Today", "Upcoming"].includes(l.bucket)
          : l.bucket === mode),
    )
    .map((l) => ({
      ...l,
      due:
        l.follow_up_date ||
        (l.follow_up_at &&
          iso(new Date(Date.parse(l.follow_up_at) + 19800000))),
    }))
    .filter((l) => l.due?.startsWith(month))
    .sort(
      (a, b) =>
        Date.parse(a.follow_up_at || a.due + "T23:59:59+05:30") -
        Date.parse(b.follow_up_at || b.due + "T23:59:59+05:30"),
    );
  const agenda = rows.filter((r) => !selected || selected === r.due);
  function move(m) {
    setMonth(m);
    select("");
  }
  return (
    <section className="board schedule">
      <h2>Follow-up calendar</h2>
      <p>
        India time · Current appointments by due date. Earlier changes appear in
        the lead timeline.
      </p>
      <div className="row">
        <button aria-label="Previous month" onClick={() => move(shift(-1))}>
          ←
        </button>
        <strong>
          {first.toLocaleString("en-IN", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
        <button aria-label="Next month" onClick={() => move(shift(1))}>
          →
        </button>
        <button
          onClick={() => {
            move(today.slice(0, 7));
            select(today);
            setMode("Pending");
          }}
        >
          Today
        </button>
        <button onClick={() => select("")}>Full month</button>
      </div>
      <div className="inputs">
        <label>
          Appointments
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            {[
              "Pending",
              "Overdue",
              "Upcoming",
              "Completed",
              "Cancelled",
              "Closed",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Assigned to
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">All owners</option>
            <option value="none">Unassigned</option>
            {staff.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.email}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="week">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((s) => (
          <b key={s}>{s}</b>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const key = month + "-" + String(i + 1).padStart(2, "0");
          const items = rows.filter((r) => r.due === key);
          return (
            <button
              key={key}
              style={
                i === 0
                  ? { gridColumnStart: ((first.getUTCDay() + 6) % 7) + 1 }
                  : {}
              }
              aria-current={today === key ? "date" : undefined}
              aria-pressed={selected === key}
              aria-label={key + " · " + items.length + " appointments"}
              onClick={() => select(selected === key ? "" : key)}
            >
              {i + 1}
              {!!items.length && (
                <span
                  className={
                    items.some((r) => r.bucket === "Overdue") ? "late" : ""
                  }
                >
                  {items.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <h3>
        {selected || "Monthly agenda"} · {agenda.length}
      </h3>
      {!agenda.length && (
        <p>No matching appointments. Open a lead to schedule a follow-up.</p>
      )}
      {agenda.map((l) => (
        <article className="panel" key={l.id}>
          <small>
            {l.due} ·{" "}
            {l.follow_up_at
              ? new Date(l.follow_up_at).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Kolkata",
                })
              : "All day"}{" "}
            · {l.bucket}
          </small>
          <h3>{l.full_name}</h3>
          <p>
            {l.follow_up_purpose || "Follow-up"} · {l.owner}
          </p>
          <div className="row">
            <button onClick={(e) => open(l, e.currentTarget)}>Open lead</button>
            {l.follow_up_date && l.bucket !== "Closed" && (
              <button onClick={() => appointment(l)}>Download ICS</button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
