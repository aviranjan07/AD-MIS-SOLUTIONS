import { useState } from "react";
import { useSample } from "../services/useSample";
import { downloadText } from "../services/sample";
const money = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR" });
function Entry({ fields, action, send, busy, label }) {
  return (
    <form
      className="inputs"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        if (values.amount) values.amount = Number(values.amount);
        if (await send({ action, ...values })) form.reset();
      }}
    >
      {fields.map(([name, title, type]) => (
        <label key={name}>
          {title}
          {type === "area" ? (
            <textarea
              name={name}
              required
              maxLength={action === "file" ? 4000 : 2000}
            />
          ) : (
            <input
              name={name}
              type={type || "text"}
              min={type === "number" ? 1 : undefined}
              max={type === "number" ? 10000000 : undefined}
              maxLength={120}
              required
            />
          )}
        </label>
      ))}
      <button disabled={busy}>{label}</button>
    </form>
  );
}
function Delivery({ project, send, busy, client }) {
  const done = project.milestones.filter((m) => m.state === "Approved").length;
  return (
    <section className="panel">
      <h2>Milestones</h2>
      <p>
        {done} of {project.milestones.length} approved · Target {project.due}
      </p>
      <progress max={project.milestones.length || 1} value={done} />
      {project.milestones.map((m, index) => (
        <article className="item" key={index}>
          <small>{m.state}</small>
          <h3>{m.name}</h3>
          {m.comment && <p>Review note · {m.comment}</p>}
          {client && m.state === "For review" && (
            <>
              <button
                disabled={busy}
                onClick={() =>
                  confirm("Approve this milestone?") &&
                  send({ action: "review", state: "Approved", index })
                }
              >
                Approve milestone
              </button>
              <Entry
                fields={[["comment", "Requested revisions"]]}
                action="review"
                label="Request changes"
                busy={busy}
                send={(b) => send({ ...b, state: "Changes requested", index })}
              />
            </>
          )}
          {!client &&
            ["In progress", "Changes requested"].includes(m.state) && (
              <button
                disabled={busy}
                onClick={() => send({ action: "review", index })}
              >
                Submit for review
              </button>
            )}
        </article>
      ))}
      {!client && (
        <Entry
          fields={[["name", "New milestone"]]}
          action="milestone"
          label="Add milestone"
          {...{ send, busy }}
        />
      )}
    </section>
  );
}
function Documents({ project, send, busy, client }) {
  return (
    <section className="panel">
      <h2>Shared documents</h2>
      {!project.files.length && <p>No documents shared yet.</p>}
      {project.files.map((f, i) => (
        <details key={f.id || i} className="item">
          <summary>{f.title}</summary>
          <p>{f.text}</p>
          <button
            onClick={() =>
              downloadText("project-note.txt", f.title + "\n\n" + f.text)
            }
          >
            Download document
          </button>
        </details>
      ))}
      {!client && (
        <Entry
          fields={[
            ["title", "Document title"],
            ["text", "Contents", "area"],
          ]}
          label="Share document"
          action="file"
          {...{ send, busy }}
        />
      )}
      <h2>Billing</h2>
      <p>
        Outstanding ·{" "}
        {money(
          project.invoices.reduce((n, i) => (i.paid ? n : n + i.amount), 0),
        )}
      </p>
      {project.invoices.map((i) => (
        <article key={i.id} className="item">
          <small>{i.paid ? "Paid" : "Due"}</small>
          <h3>
            {i.title} · {money(i.amount)}
          </h3>
          <div className="row">
            <button
              onClick={() =>
                downloadText(
                  "invoice-" + i.id + ".txt",
                  [
                    "ADSolutions · SAMPLE ONLY",
                    "Invoice " + i.id,
                    project.name,
                    i.title,
                    money(i.amount),
                    i.paid ? "Paid" : "Due",
                  ].join("\n"),
                )
              }
            >
              Download invoice
            </button>
            {!client && !i.paid && (
              <button
                disabled={busy}
                onClick={() =>
                  confirm(
                    "Mark this sample invoice paid? No payment will be taken.",
                  ) && send({ action: "paid", id: i.id })
                }
              >
                Mark paid
              </button>
            )}
          </div>
        </article>
      ))}
      {!client && (
        <Entry
          fields={[
            ["title", "Invoice description"],
            ["amount", "Whole rupees", "number"],
          ]}
          label="Issue invoice"
          action="invoice"
          {...{ send, busy }}
        />
      )}
    </section>
  );
}
function Support({ tickets, busy, send }) {
  const [status, setStatus] = useState("All");
  const visible = tickets.filter(
    (t) => status === "All" || t.closed === (status === "Resolved"),
  );
  return (
    <section className="panel">
      <h2>Support inbox</h2>
      <Entry
        fields={[
          ["title", "Subject"],
          ["text", "Message", "area"],
        ]}
        action="ticket"
        label="Open request"
        busy={busy}
        send={async (b) => {
          const ok = await send(b);
          if (ok) setStatus("All");
          return ok;
        }}
      />
      <div className="row">
        {["All", "Open", "Resolved"].map((s) => (
          <button
            key={s}
            aria-pressed={s === status}
            onClick={() => setStatus(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {!visible.length && <p>No matching requests.</p>}
      {visible.map((t) => (
        <article key={t.id} className="item">
          <small>{t.closed ? "Resolved" : "Open"}</small>
          <h3>{t.title}</h3>
          {t.messages.map((m, i) => (
            <blockquote key={i}>
              <small>
                {m.client ? "Client" : "ADSolutions"} ·{" "}
                {new Date(m.at).toLocaleString("en-IN")}
              </small>
              <p>{m.text}</p>
            </blockquote>
          ))}
          {!t.closed && (
            <Entry
              fields={[["text", "Reply", "area"]]}
              action="reply"
              label="Send reply"
              busy={busy}
              send={(b) => send({ ...b, id: t.id })}
            />
          )}
          <button
            disabled={busy}
            onClick={() => send({ action: "toggle", id: t.id })}
          >
            {t.closed ? "Reopen" : "Resolve"}
          </button>
        </article>
      ))}
    </section>
  );
}
export default function Projects({ client, viewAs }) {
  const { data, busy, save, feedback } = useSample(viewAs, "projects");
  const [id, setId] = useState("");
  const lead = typeof viewAs==="function"?null:new URLSearchParams(location.search).get("lead");
  const [view, setView] = useState("Delivery");
  const project = data?.projects.find((p) => p.id === id) || data?.projects[0];
  const tickets = data?.tickets.filter((t) => t.project === project.id);
  const props = {
    client,
    project,
    busy,
    send: (payload) => save({ ...payload, project: project.id }),
  };
  return (
    <main className="board">
      <small>
        {project?.company || "Client services"} /{" "}
        {client ? "Client portal" : "Project administration"}
      </small>
      <h1>{project?.name || "Client work"}</h1>
      {feedback}
      {!client && (
        <details open={!!lead} className="panel">
          <summary>
            Create project for{" "}
            {lead ? "the selected converted lead" : "Cedar Studio"}
          </summary>
          {lead && <a href="/workspace#projects">Clear selected lead</a>}
          <Entry
            fields={[
              ["name", "Project name"],
              ["due", "Target date", "date"],
            ]}
            label="Create project"
            action="create"
            busy={busy}
            send={async (b) => {
              const ok = await save({ ...b, lead });
              if (ok) {
                setId("");
                setView("Delivery");
                history.replaceState(null, "", "/workspace#projects");
              }
              return ok;
            }}
          />
        </details>
      )}
      {project && (
        <>
          <label>
            Project
            <select value={project.id} onChange={(e) => setId(e.target.value)}>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {!client && typeof viewAs!=="function" && (
            <a
              href={
                project.clientId === "cedar"
                  ? "/workspace/client"
                  : "/workspace/client?account=" + project.clientId
              }
            >
              Preview as {project.company}
            </a>
          )}
          <nav className="row">
            {["Delivery", "Documents & billing", "Support"].map((v) => (
              <button
                key={v}
                aria-pressed={v === view}
                onClick={() => setView(v)}
              >
                {v}
                {v === "Support"
                  ? " · " + tickets.filter((t) => !t.closed).length
                  : ""}
              </button>
            ))}
          </nav>
          <div key={project.id}>
            {view === "Delivery" ? (
              <Delivery {...props} />
            ) : view === "Support" ? (
              <Support {...props} tickets={tickets} />
            ) : (
              <Documents {...props} />
            )}
          </div>
        </>
      )}
    </main>
  );
}
