import { useEffect, useState } from "react";
import { request, manageUser } from "../services/access";
function dateTime(value) {
  return value ? new Date(value).toLocaleString("en-IN") : "Unavailable";
}
export default function Directory({ account }) {
  const { profile, demo } = account;
  const [users, setUsers] = useState([]);
  const [selected, select] = useState("");
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [load, reload] = useState(0);
  useEffect(() => {
    if (!demo) return;
    let active = true;
    request("/users")
      .then((data) => {
        if (active) setUsers(data.users);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [demo, load]);
  const current = users.find((u) => u.id === selected);
  const filtered = users.filter(
    (u) =>
      (!role || u.role === role) &&
      (!status || u.active === (status === "Active")) &&
      (u.name + " " + u.email)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const label = (id) => profile.choices.find((r) => r.id === id)?.label;
  async function change(payload) {
    if (busy) return;
    if (
      payload.action !== "invite" &&
      !confirm("Confirm " + payload.action + " for " + current.name + "?")
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { user } = await manageUser(payload, demo);
      setUsers((old) => [user, ...old.filter((u) => u.id !== user.id)]);
      select(user.id);
      setForm(null);
      setStatus("");
      setSearch("");
      setRole("");
      setNotice(
        payload.action === "invite"
          ? "Invitation pending · no email sent."
          : payload.action === "reset"
            ? "Reset invitation recorded · no email sent."
            : "Sample account updated.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="board directory">
      <small>Access / Accounts</small>
      <h1>User directory</h1>
      {!demo ? (
        <section className="panel">
          <h2>Provisioning is on hold</h2>
          <p>
            Live accounts are managed by the authorized Supabase operator. No
            directory or invitations are connected. Sign out and use the
            isolated local demo to exercise this workflow with synthetic users.
          </p>
          <a href="/profile">Account settings</a>
        </section>
      ) : (
        <>
          <p>
            Manage sample accounts only. Pending invitations never send mail or
            create credentials.
          </p>
          <div className="inputs">
            <label>
              Find users
              <input
                type="search"
                placeholder="Name or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <label>
              Role filter
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">All roles</option>
                {profile.choices.map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status filter
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </label>
            <button
              disabled={busy}
              onClick={() => {
                setForm({});
                select("");
                setNotice("");
              }}
            >
              Invite user
            </button>
          </div>
          {error && (
            <p role="alert">
              {error}{" "}
              <button
                onClick={() => {
                  setError("");
                  reload((n) => n + 1);
                }}
              >
                Retry directory
              </button>
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          {form ? (
            <form
              className="panel"
              key={form.id || "new"}
              onSubmit={(e) => {
                e.preventDefault();
                change({
                  action: form.id ? "edit" : "invite",
                  id: form.id,
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                });
              }}
            >
              <h2>{form.id ? "Edit account" : "Create invitation"}</h2>
              <div className="inputs">
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    defaultValue={form.name}
                    maxLength={90}
                  />
                </label>
                <label>
                  Email address
                  <input
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    defaultValue={form.email}
                  />
                </label>
                <label>
                  Account role
                  <select name="role" required defaultValue={form.role || ""}>
                    <option value="">Choose role</option>
                    {profile.choices
                      .filter((r) => r.assignable)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Department
                  <input
                    name="department"
                    maxLength={90}
                    defaultValue={form.department}
                    placeholder="Optional"
                  />
                </label>
              </div>
              <div className="row">
                <button disabled={busy}>
                  {form.id ? "Save changes" : "Submit invitation"}
                </button>
                <button type="button" onClick={() => setForm(null)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            current && (
              <section className="panel">
                <small>
                  {label(current.role)} · {current.invitation}
                </small>
                <h2>{current.name}</h2>
                <p>
                  {current.email} · {current.department} ·{" "}
                  {current.active ? "Active" : "Inactive"}
                </p>
                <p>
                  Created {dateTime(current.created)} · Last login{" "}
                  {dateTime(current.lastLogin)}
                </p>
                {current.editable ? (
                  <div className="row">
                    <button disabled={busy} onClick={() => setForm(current)}>
                      Edit account
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        change({
                          action: current.active ? "disable" : "enable",
                          id: current.id,
                        })
                      }
                    >
                      {current.active
                        ? "Deactivate account"
                        : "Activate account"}
                    </button>
                    {current.active && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          change({ action: "reset", id: current.id })
                        }
                      >
                        Request password reset
                      </button>
                    )}
                  </div>
                ) : (
                  <p>Protected account · read only</p>
                )}
                <h3>Recent activity</h3>
                {current.activity.length ? (
                  current.activity.slice(0, 5).map((a, i) => (
                    <p key={i}>
                      {a.message} · {dateTime(a.at)}
                    </p>
                  ))
                ) : (
                  <p>No activity recorded.</p>
                )}
                <button onClick={() => select("")}>Close details</button>
              </section>
            )
          )}
          <h3>{filtered.length} matching accounts</h3>
          {filtered.map((u) => (
            <article key={u.id} className="account-row">
              <div>
                <b>{u.name}</b>
                <p>{u.email}</p>
              </div>
              <span>{label(u.role)}</span>
              <span>
                {u.active ? "Active" : "Inactive"} · {u.invitation}
              </span>
              <button
                aria-label={"Details for " + u.name}
                disabled={busy}
                onClick={() => {
                  select(u.id);
                  setForm(null);
                  setNotice("");
                  window.scrollTo(0, 0);
                }}
              >
                Details
              </button>
            </article>
          ))}
        </>
      )}
    </main>
  );
}
