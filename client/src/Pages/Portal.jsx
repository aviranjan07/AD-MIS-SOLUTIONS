import { useEffect, useState } from "react";
import { request, portalFetch } from "../services/access";
import { supabase } from "../services/supabase";
import { PasswordForm } from "./AdminLogin";
import Directory from "./Directory";
import AdminDashboard from "./AdminDashboard";
import { Team } from "./Team";
import Projects from "./Projects";
import Academy from "./Academy";
import { courses } from "./courses";
import "./workspace.css";

function useData(path) {
  const [data, set] = useState(null);
  const [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    if (path)
      request(path)
        .then((r) => {
          if (active) set(r);
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    return () => {
      active = false;
    };
  }, [path]);
  return [data, error];
}
function EditSetting({ value, label, save }) {
  const [notice, set] = useState("");
  const [busy, wait] = useState(false);
  return (
    <form
      className="inputs"
      onSubmit={async (e) => {
        e.preventDefault();
        const v = new FormData(e.currentTarget).get("value").trim();
        if (!v) return set("Enter a value.");
        wait(true);
        try {
          await save(v);
          set("Saved.");
        } catch (err) {
          set(err.message);
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        {label}
        <input required maxLength={90} name="value" defaultValue={value} />
      </label>
      <button disabled={busy}>Save</button>
      <p role="status">{notice}</p>
    </form>
  );
}
function Settings({ account, refresh }) {
  const { profile: p, demo } = account;
  return (
    <main className="board">
      <h1>Profile & security</h1>
      <section className="panel">
        <small>
          {p.label} · {p.department}
        </small>
        <h2>{p.name}</h2>
        <p>{p.email}</p>
        <EditSetting
          label="Display name"
          value={p.name}
          save={async (name) => {
            if (demo) await request("/profile", { name });
            else {
              const { error } = await supabase.auth.updateUser({
                data: { full_name: name },
              });
              if (error) throw Error("Unable to update this profile.");
            }
            await refresh();
          }}
        />
      </section>
      <section className="panel">
        <h2>Password</h2>
        {demo ? (
          <p>
            Local demos use single-use access codes. Sign out and open the demo
            selector to get a fresh code. Administrators can simulate reset
            invitations in the directory.
          </p>
        ) : (
          <PasswordForm finish={() => location.assign(p.home)} />
        )}
      </section>
    </main>
  );
}
function ReadOnly({ path }) {
  const [data, error] = useData(path);
  const rows = data?.team || data?.projects || data?.entries;
  return (
    <div className="board">
      <section className="panel">
        {error ? (
          <p role="alert">{error}</p>
        ) : !rows ? (
          <p role="status">Loading…</p>
        ) : !rows.length ? (
          <p>No records assigned.</p>
        ) : (
          rows.map((item, i) => (
            <article className="item" key={i}>
              <strong>{item.name || item.actor}</strong>
              <p>
                {item.message || item.team || "Delivery"} ·{" "}
                {item.at
                  ? new Date(item.at).toLocaleString()
                  : item.due || item.count + " leads"}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
function Learning({ account, refresh }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      {account.profile.permissions.includes("courses.manage") && (
        <section className="board">
          <h2>Course availability</h2>
          <p>
            Control which lessons appear in this isolated portal. Progress is
            retained while a course is hidden.
          </p>
          {courses.map((c) => (
            <div key={c.id} className="row">
              {c.title}
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await request("/catalog", { id: c.id });
                    await refresh();
                  } catch (e) {
                    setError(e.message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {account.courses.includes(c.id) ? "Unpublish" : "Publish"}
              </button>
            </div>
          ))}
          {error && <p role="alert">{error}</p>}
        </section>
      )}
      <Academy
        learning={{
          ids: account.courses,
          records: account.records,
          write: (id, record) => request("/learning", { id, record }),
        }}
      />
    </>
  );
}
function Overview({ account, refresh, title }) {
  const p = account.profile;
  const [extra, error] = useData(
    account.demo
      ? p.permissions.includes("crm.own") || p.permissions.includes("crm.team")
        ? "/modules/enquiries?page=1"
        : p.permissions.includes("projects.own")
          ? "/modules/projects"
          : null
      : null,
  );
  const counts = { ...account.counts };
  if (extra?.stats)
    Object.assign(counts, {
      Leads: extra.stats.total,
      Today: extra.stats.Today,
      Overdue: extra.stats.Overdue,
    });
  if (extra?.projects)
    Object.assign(counts, {
      Projects: extra.projects.length,
      "Open tickets": extra.tickets.filter((t) => !t.closed).length,
    });
  const [status, setStatus] = useState("");
  return (
    <section className="board welcome">
      <small>{title}</small>
      <h1>Welcome, {p.name}</h1>
      <div className="cards">
        {Object.entries(counts).map(([key, value]) => (
          <article className="metric" key={key}>
            {key}
            <h2>{value}</h2>
          </article>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="cards">
        <article className="panel">
          <h3>Notifications</h3>
          <p>
            {account.settings?.notice ||
              "Your session is active. Review your profile and security settings."}
          </p>
          {account.unread ? (
            <button
              onClick={async () => {
                try {
                  await request("/read", {});
                  await refresh();
                } catch (e) {
                  setStatus(e.message);
                }
              }}
            >
              Mark as read
            </button>
          ) : (
            account.demo && <small>Read</small>
          )}
          {status && <p role="alert">{status}</p>}
        </article>
        <article className="panel">
          <h3>Recent activity</h3>
          {account.activity ? (
            account.activity.slice(0, 4).map((a, i) => (
              <p key={i}>
                {a.message} · {new Date(a.at).toLocaleString()}
              </p>
            ))
          ) : (
            <p>
              {p.lastLogin
                ? "Last sign-in · " + new Date(p.lastLogin).toLocaleString()
                : "Session verified"}
            </p>
          )}
        </article>
      </div>
    </section>
  );
}
function Module({ account, path, refresh, session, logout, onDenied }) {
  const { profile: p, demo } = account;
  const can = (key) => p.permissions.includes(key);
  if (path === "/profile") return <Settings {...{ account, refresh }} />;
  if (path === "/admin/users") return <Directory account={account} />;
  const crm = [
    "/admin",
    "/manager",
    "/employee",
    "/portal/leads",
    "/portal/reports",
  ].includes(path);
  if (crm && (demo || can("crm.manage") || can("crm.own"))) {
    const query =
      path === "/portal/reports"
        ? { page: 1, analytics: 1, period: "Custom" }
        : undefined;
    return (
      <AdminDashboard
        embedded
        initialQuery={query}
        session={session || { user: p }}
        transport={demo ? portalFetch : undefined}
        onDenied={onDenied}
        onLogout={logout}
      />
    );
  }
  if (!demo)
    return (
      <section className="board">
        <div className="panel">
          <h2>Live integration pending</h2>
          <p>
            This module requires an approved service connection. Your account
            data stays separate from the public examples.
          </p>
          <a href="/workspace">Explore synthetic records</a> ·{" "}
          <a href="/academy">Visit public lessons</a>
        </div>
      </section>
    );
  if (path === "/portal/settings")
    return (
      <main className="board">
        <h2>Workspace announcement</h2>
        <EditSetting
          label="Notice for signed-in users"
          value={account.settings.notice}
          save={async (notice) => {
            await request("/settings", { notice });
            await refresh();
          }}
        />
      </main>
    );
  if (path === "/portal/audit") return <ReadOnly path="/audit" />;
  if (path === "/portal/team")
    return can("team.manage") ? (
      <Team viewAs={portalFetch} />
    ) : (
      <ReadOnly path="/modules/team" />
    );
  if (path === "/student" || path === "/portal/academy")
    return <Learning {...{ account, refresh }} />;
  if (path === "/client" || path === "/portal/projects")
    return can("projects.summary") ? (
      <ReadOnly path="/modules/projects" />
    ) : (
      <Projects
        viewAs={portalFetch}
        client={path === "/client" || !can("projects.manage")}
      />
    );
  return <Directory account={account} />;
}
export default function Portal(props) {
  const { account, path, logout, refresh } = props;
  const p = account.profile;
  const title = p.routes.find(([url]) => url === path)?.[1];
  const dashboard = title?.endsWith("dashboard");
  useEffect(() => {
    document.title = title + " | ADSolutions";
  }, [title]);
  return (
    <div className="desk portal">
      <header className="desk-top">
        <a href="/">
          AD<span>Solutions</span>
        </a>
        <span>
          {p.label} · {p.email}
        </span>
        <button onClick={logout}>Sign out</button>
      </header>
      {account.demo && (
        <div className="desk-info">
          Local role demo · Synthetic records only · No real invitations or
          payments. Session expires at{" "}
          {new Date(account.expires).toLocaleTimeString()}.
        </div>
      )}
      <nav className="access-nav" aria-label="Account navigation">
        {p.routes.map(([url, label]) => (
          <a
            key={url}
            href={url}
            aria-current={path === url ? "page" : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
      {dashboard ? (
        <Overview {...{ account, refresh, title }} />
      ) : (
        <div className="access-title">{title}</div>
      )}
      <Module {...props} />
    </div>
  );
}
