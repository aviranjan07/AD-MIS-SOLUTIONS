import { useState } from "react";
import { useSample } from "../services/useSample";

export function Team({ preview, viewAs="admin" }) {
  const { data, save, busy, feedback } = useSample(viewAs, "team");
  const [filter, setFilter] = useState("");
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState("All");
  const members = data?.team || [];
  const visible = members.filter(
    (m) =>
      (status === "All" || m.active === (status === "Active")) &&
      [m.name, m.team, m.email]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  return (
    <main className="board">
      <small>Operations / Directory</small>
      <h1>Employees</h1>
      <p>
        {members.filter((m) => m.active).length} active ·{" "}
        {members.reduce((n, m) => n + m.count, 0)} assigned leads · Changes
        affect this sample only.
      </p>
      <form
        key={editing?.user_id || "add"}
        className="panel inputs"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (
            await save({
              action: "save",
              id: editing?.user_id,
              ...Object.fromEntries(new FormData(form)),
            })
          ) {
            form.reset();
            setEditing(null);
            setFilter("");
            setStatus("All");
          }
        }}
      >
        <label>
          Employee name
          <input
            required
            maxLength={120}
            name="name"
            defaultValue={editing?.name}
          />
        </label>
        <label>
          Work email
          <input
            type="email"
            required
            maxLength={254}
            name="email"
            defaultValue={editing?.email}
          />
        </label>
        <label>
          Department
          <input
            name="team"
            required
            maxLength={120}
            defaultValue={editing?.team}
          />
        </label>
        <button disabled={busy}>
          {editing ? "Save profile" : "Add employee"}
        </button>
        {editing && (
          <button type="button" onClick={() => setEditing(null)}>
            Cancel edit
          </button>
        )}
      </form>
      {feedback}
      <div className="inputs">
        <label>
          Search directory
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
        <label>
          Membership
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {["All", "Active", "Inactive"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="cards">
        {visible.map((m) => (
          <article key={m.user_id} className="panel">
            <small>
              {m.active ? "Active" : "Inactive"} · {m.team}
            </small>
            <h2>{m.name}</h2>
            <p>{m.email}</p>
            <strong>{m.count} assigned</strong>
            <div className="row">
              <button
                disabled={busy}
                onClick={() => {
                  setEditing(m);
                  window.scrollTo(0, 0);
                }}
              >
                Edit
              </button>
              {preview && m.active && (
                <button disabled={busy} onClick={() => preview(m)}>
                  View as employee
                </button>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const action = e.nativeEvent.submitter.value;
                const target = new FormData(e.currentTarget).get("target");
                if (
                  confirm(
                    action +
                      " " +
                      m.name +
                      "? " +
                      (m.count
                        ? "All " +
                          m.count +
                          " leads will move to " +
                          (members.find((x) => x.user_id === target)?.name ||
                            "Unassigned") +
                          "."
                        : ""),
                  )
                )
                  save({ action, id: m.user_id, target });
              }}
            >
              {m.count > 0 && (
                <label>
                  Move all leads to
                  <select name="target">
                    <option value="">Unassigned</option>
                    {members
                      .filter((x) => x.active && x !== m)
                      .map((x) => (
                        <option value={x.user_id} key={x.user_id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <div className="row">
                {m.count > 0 && (
                  <button disabled={busy} value="transfer">
                    Transfer leads
                  </button>
                )}
                <button
                  disabled={busy}
                  value={m.active ? "deactivate" : "activate"}
                >
                  {m.active ? "Deactivate" : "Reactivate"}
                </button>
              </div>
            </form>
          </article>
        ))}
      </div>
      {!busy && !visible.length && <p>No employees match this selection.</p>}
    </main>
  );
}
export function NewLead() {
  const { save, busy, feedback } = useSample("admin", "enquiries", false);
  return (
    <main className="board">
      <small>Pipeline / Manual entry</small>
      <h1>New enquiry</h1>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save(Object.fromEntries(new FormData(e.currentTarget))))
            location.hash = "leads";
        }}
      >
        <div className="inputs">
          {[
            ["full_name", "Full name"],
            ["email", "Email"],
            ["company_name", "Company"],
            ["phone", "Phone"],
            ["service", "Service"],
          ].map(([k, title]) => (
            <label key={k}>
              {title}
              <input
                name={k}
                required={!["company_name", "phone"].includes(k)}
                maxLength={k === "phone" ? 30 : 120}
                type={k === "email" ? "email" : "text"}
              />
            </label>
          ))}
        </div>
        <label>
          Project details
          <textarea name="project_details" maxLength={2000} required />
        </label>
        {feedback}
        <button disabled={busy}>Create lead</button>
      </form>
    </main>
  );
}
