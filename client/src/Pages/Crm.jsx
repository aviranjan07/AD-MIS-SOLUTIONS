import { useState, useEffect } from "react";
import "./crm.css";
import { downloadText } from "../services/sample";

function ist(value) {
  return new Date(new Date(value).getTime() + 19800000)
    .toISOString()
    .slice(0, 16);
}
const stamp = (v) => (v ? ist(v).replace("T", " ") : "—");
const rate = (n, d) => (d ? ((100 * (n || 0)) / d).toFixed(1) + "%" : "—");
const periods = [
  "Last 7 days",
  "Last 30 days",
  "Last 90 days",
  "This month",
  "Custom",
];
function range(period) {
  const to = ist(Date.now()).slice(0, 10);
  const days = [7, 30, 90][periods.indexOf(period)];
  const from = days
    ? ist(Date.now() - (days - 1) * 86400000).slice(0, 10)
    : to.slice(0, 8) + "01";
  return { analytics: "1", period, from, to };
}
function Choice({ label, value, items, onChange }) {
  return (
    <label>
      {label}
      <select value={value || ""} onChange={(e) => onChange(e.target.value)}>
        {items.map((item) => {
          const [id, title] = Array.isArray(item) ? item : [item, item];
          return (
            <option key={id} value={id}>
              {title}
            </option>
          );
        })}
      </select>
    </label>
  );
}
export function Controls({ query, setQuery, result, statuses, download }) {
  const update = (patch) => setQuery({ ...query, ...patch, page: 1 });
  const options = (label, key, items) => (
    <Choice
      label={label}
      value={query[key]}
      items={items}
      onChange={(value) => update({ [key]: value })}
    />
  );
  const analytics = query.analytics;
  const views = [
    ["All leads", {}],
    ["New leads", { status: "New" }],
    ["Unassigned leads", { owner: "none" }],
    ["My assigned leads", { owner: "mine" }],
    ["Today's follow-ups", { bucket: "Today" }],
    ["Overdue leads", { bucket: "Overdue" }],
    ["Converted leads", { status: "Converted" }],
    ["Lost leads", { status: "Lost" }],
  ];
  return (
    <div className="crm">
      <nav>
        {views.map(([name, filters]) => (
          <button key={name} onClick={() => setQuery({ page: 1, ...filters })}>
            {name}
          </button>
        ))}
        <button
          aria-pressed={!!analytics}
          onClick={() => setQuery({ ...range(periods[1]), page: 1 })}
        >
          Analytics
        </button>
      </nav>
      <div className="crm-fields">
        {analytics ? (
          <Choice
            label="Reporting period"
            value={query.period}
            items={periods}
            onChange={(p) => update(p === "Custom" ? { period: p } : range(p))}
          />
        ) : (
          <>
            {options("Search in", "field", [
              ["", "All fields"],
              ["full_name", "Name"],
              ["email", "Email"],
              ["phone", "Phone"],
              ["company_name", "Company"],
            ])}
            <label>
              Search
              <input
                type="search"
                placeholder="Search leads…"
                maxLength={250}
                value={query.search || ""}
                onChange={(e) => update({ search: e.target.value })}
              />
            </label>
            {options("Status", "status", [["", "All statuses"], ...statuses])}
            {options("Service", "service", [
              ["", "All services"],
              ...(result.services || []),
            ])}
            {options("Owner", "owner", [
              ["", "All owners"],
              ["none", "Unassigned"],
              ["mine", "My leads"],
              ...(result.staff || []).map((s) => [s.user_id, s.email]),
            ])}
            {options("Follow-up", "bucket", [
              ["", "All follow-ups"],
              "Today",
              "Upcoming",
              "Overdue",
              "Completed",
              "Cancelled",
              "None",
              "Closed",
            ])}
            {options("Sort by", "sort", [
              ["created_at", "Submitted"],
              ["follow_up_at", "Due"],
              ["full_name", "Name"],
              "status",
              "service",
              "owner",
            ])}
            {options("Order", "direction", [
              ["desc", "Descending"],
              ["asc", "Ascending"],
            ])}
          </>
        )}
        {["from", "to"].map((k) => (
          <label key={k}>
            Created {k} · IST
            <input
              type="date"
              value={query[k] || ""}
              onChange={(e) =>
                update({
                  [k]: e.target.value,
                  ...(analytics ? { period: "Custom" } : {}),
                })
              }
            />
          </label>
        ))}
        {!analytics && <button onClick={download}>Export CSV</button>}
      </div>
    </div>
  );
}
export function Analytics({ data, query }) {
  const { stats, charts } = data;
  return (
    <section className="crm">
      <h2>Lead analytics</h2>
      <p>
        {query.from || "Earliest"} – {query.to || "Latest"}
      </p>
      <button
        onClick={() =>
          downloadText(
            "crm-report.json",
            JSON.stringify(
              { from: query.from, to: query.to, ...data },
              null,
              2,
            ),
            "application/json",
          )
        }
      >
        Download report
      </button>
      <p>
        Current conversions ÷ all leads created in the selected period,
        including lost and open leads. Dates are inclusive in IST.
      </p>
      <div className="crm-grid">
        {[
          "total",
          "New",
          "Contacted",
          "In Progress",
          "Converted",
          "Lost",
          "Unassigned",
          "Overdue",
        ].map((k) => (
          <article key={k}>
            {k === "total"
              ? "Total leads"
              : k === "Overdue"
                ? "Overdue follow-ups"
                : k}
            <strong>{stats[k] || 0}</strong>
          </article>
        ))}
        <article>
          Conversion rate<strong>{rate(stats.Converted, stats.total)}</strong>
        </article>
      </div>
      {!stats.total ? (
        <p>No leads in this period.</p>
      ) : (
        <div className="crm-charts">
          {Object.entries({
            status: "Status",
            daily: "Leads by creation date",
            monthly: "Monthly conversion by creation month",
            service: "Service",
            source: "Source",
            owner: "Owner · leads and conversions",
          }).map(([key, title]) => {
            const series = charts[key];
            const max = series.reduce((m, r) => Math.max(m, r.total), 1);
            return (
              !!series.length && (
                <article key={key}>
                  <h3>{title}</h3>
                  {series.map((r) => (
                    <div className="crm-bar" key={r.label}>
                      <span>{r.label}</span>
                      <progress
                        max={key === "monthly" ? r.total : max}
                        value={key === "monthly" ? r.converted : r.total}
                      />
                      <b>
                        {key === "monthly"
                          ? rate(r.converted, r.total)
                          : r.total}
                        {key === "owner" && " · " + r.converted + " converted"}
                      </b>
                    </div>
                  ))}
                </article>
              )
            );
          })}
        </div>
      )}
    </section>
  );
}
export function Actions({ lead, staff, save, busy,team=false }) {
  const pending = !!lead.follow_up_date;
  const [owner, setOwner] = useState(lead.assigned_to || "");
  return (
    <section className="crm">
      <h3>Ownership</h3>
      <div className="crm-fields">
        <Choice
          label="Lead owner"
          items={[
            ...(team?[]:[["", "Unassigned"]]),
            ...staff.map((s) => [s.user_id, s.email]),
          ]}
          value={owner}
          onChange={setOwner}
        />
        <button
          disabled={busy || owner === (lead.assigned_to || "")}
          onClick={() =>
            save("assignment", { owner: owner || null }, "Change lead owner?")
          }
        >
          Save owner
        </button>
      </div>
      <h3>Follow-up · IST</h3>
      <form
        className="crm-fields"
        onSubmit={(e) => {
          e.preventDefault();
          const { at, purpose, notes } = Object.fromEntries(
            new FormData(e.currentTarget),
          );
          save(
            "follow-up",
            { action: "schedule", at: at + ":00+05:30", purpose, notes },
            pending ? "Reschedule this follow-up?" : "",
          );
        }}
      >
        <label>
          Due
          <input
            name="at"
            type="datetime-local"
            required
            defaultValue={
              pending
                ? lead.follow_up_at
                  ? ist(lead.follow_up_at)
                  : lead.follow_up_date + "T23:59"
                : ""
            }
          />
        </label>
        <label>
          Purpose
          <input
            name="purpose"
            required
            maxLength={200}
            defaultValue={pending ? lead.follow_up_purpose || "Follow-up" : ""}
          />
        </label>
        <label>
          Notes
          <textarea
            name="notes"
            maxLength={2000}
            defaultValue={pending ? lead.follow_up_notes || "" : ""}
          />
        </label>
        <button disabled={busy}>{pending ? "Reschedule" : "Schedule"}</button>
        {pending &&
          ["complete", "cancel"].map((action) => (
            <button
              type="button"
              key={action}
              disabled={busy}
              onClick={() =>
                save(
                  "follow-up",
                  { action },
                  "Confirm " + action + " follow-up?",
                )
              }
            >
              {action}
            </button>
          ))}
      </form>
    </section>
  );
}
export function Timeline({ lead, history, notes, load, version, staff }) {
  const [category, setCategory] = useState("All activity");
  const [order, setOrder] = useState("Oldest first");
  const [events, setEvents] = useState(null);
  useEffect(() => {
    let active = true;
    load(lead.id)
      .then((data) => {
        if (active) setEvents(data.events);
      })
      .catch(() => {
        if (active) setEvents(false);
      });
    return () => {
      active = false;
    };
  }, [lead.id, load, version]);
  const describe = (v) => {
    if ("assigned_to" in v)
      return (
        staff.find((s) => s.user_id === v.assigned_to)?.email ||
        v.assigned_to ||
        "Unassigned"
      );
    return (
      [
        v.follow_up_status,
        v.follow_up_at ? stamp(v.follow_up_at) : v.follow_up_date,
        v.follow_up_purpose,
        v.follow_up_notes,
      ]
        .filter(Boolean)
        .join(" · ") || "None"
    );
  };
  const entries = [
    [lead.created_at, lead.email, "Enquiry created", lead.service],
    ...notes.map((n) => [
      n.created_at,
      n.created_by_email,
      "Note added",
      n.note,
    ]),
    ...history.map((h) => [
      h.changed_at,
      h.changed_by_email,
      { Converted: "Enquiry converted", Lost: "Marked lost" }[h.new_status] ||
        "Status changed",
      h.old_status + " → " + h.new_status,
    ]),
    ...(events || []).map((e) => [
      e.happened_at,
      e.actor,
      e.activity,
      describe(e.previous) + " → " + describe(e.current_value),
    ]),
  ];
  const filtered = entries.filter(
    ([, , title]) =>
      category === "All activity" ||
      (category === "Ownership"
        ? title.startsWith("Lead ")
        : category === "Follow-ups"
          ? title.startsWith("Follow-up")
          : category === "Notes"
            ? title === "Note added"
            : /Status|lost|converted|created/.test(title)),
  );
  return (
    <section className="crm">
      <h3>Activity · #{lead.id}</h3>
      <div className="crm-fields">
        <Choice
          label="Activity type"
          value={category}
          items={[
            "All activity",
            "Ownership",
            "Follow-ups",
            "Notes",
            "Lifecycle",
          ]}
          onChange={setCategory}
        />
        <Choice
          label="Sequence"
          value={order}
          items={["Oldest first", "Newest first"]}
          onChange={setOrder}
        />
      </div>
      {!filtered.length && events && <p>No matching activity.</p>}
      {events === null && <p>Loading activity…</p>}
      {events === false && (
        <p role="alert">Assignment and follow-up history unavailable.</p>
      )}
      <ol>
        {filtered
          .sort(
            (a, b) =>
              (Date.parse(a[0]) - Date.parse(b[0])) *
              (order === "Newest first" ? -1 : 1),
          )
          .map(([at, actor, title, details], i) => (
            <li key={i}>
              <b>{title}</b>
              <p>{details}</p>
              <small>
                {stamp(at)} IST · {actor || "Unknown"}
              </small>
            </li>
          ))}
      </ol>
    </section>
  );
}
