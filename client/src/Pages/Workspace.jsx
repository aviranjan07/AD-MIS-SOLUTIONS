import { useState, useMemo, useEffect } from "react";
import AdminDashboard from "./AdminDashboard";
import { sample, sampleFetch } from "../services/sample";
import { Team, NewLead } from "./Team";
import Projects from "./Projects";
import Website from "./Website";
import "../App.css";
import "../index.css";
import "./workspace.css";

const tabs = {
  leads: "Leads",
  create: "New enquiry",
  team: "Employees",
  projects: "Client work",
  website: "Website analytics",
};
export default function Workspace() {
  const client = location.pathname.replace(/\/+$/, "") === "/workspace/client";
  const [tab, setTab] = useState(
    client
      ? "projects"
      : Object.hasOwn(tabs, location.hash.slice(1))
        ? location.hash.slice(1)
        : "leads",
  );
  const [member, setMember] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const account = new URLSearchParams(location.search).get("account");
  const view = client
    ? account
      ? "client:" + account
      : "client"
    : member?.user_id || "admin";
  const transport = useMemo(() => sampleFetch(view), [view]);
  useEffect(() => {
    const change = () => {
      const key = location.hash.slice(1);
      if (key !== "projects" && location.search)
        history.replaceState(null, "", location.pathname + location.hash);
      setTab(Object.hasOwn(tabs, key) ? key : "leads");
      setMember(null);
      setError("");
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  async function reset() {
    if (
      !confirm(
        "Reset all sample leads, employees and client projects in this tab?",
      )
    )
      return;
    try {
      await sample("admin", "reset");
      setVersion((v) => v + 1);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }
  function exit() {
    setMember(null);
    setError("");
    location.hash = "team";
  }
  return (
    <div className="desk">
      <header className="desk-top">
        <a href="/">
          ADS<span>olutions</span>
        </a>
        <nav>
          {client ? (
            <>
              <a href="/workspace#projects">Admin preview</a>
              <a href="/academy">Academy</a>
            </>
          ) : member ? (
            <button onClick={exit}>Return to employees</button>
          ) : (
            <>
              {Object.entries(tabs).map(([key, title]) => (
                <a
                  key={key}
                  aria-current={tab === key ? "page" : undefined}
                  href={"#" + key}
                >
                  {title}
                </a>
              ))}
              <a href="/workspace/client">Client preview</a>
              <button onClick={reset}>Reset sample</button>
            </>
          )}
        </nav>
      </header>
      <div className="desk-info">
        Sample workspace ·{" "}
        {client ? "Client" : member ? "Employee" : "Administrator"} preview ·
        Use fictional data only. Records expire after two hours idle or a local
        server restart.
      </div>
      {error ? (
        <section className="board" role="alert">
          {error}
          <button
            onClick={() => {
              setError("");
              setMember(null);
            }}
          >
            Return to sample
          </button>
        </section>
      ) : (
        <div key={version}>
          {client || tab === "projects" ? (
            <Projects client={client} viewAs={view} />
          ) : member || tab === "leads" ? (
            <AdminDashboard
              key={view}
              session={{
                user: {
                  email: member?.email || "admin@example.test",
                  id: view,
                },
              }}
              transport={transport}
              onDenied={setError}
              onLogout={member ? exit : () => location.assign("/")}
            />
          ) : tab === "team" ? (
            <Team preview={setMember} />
          ) : tab === "create" ? (
            <NewLead />
          ) : (
            <Website />
          )}
        </div>
      )}
    </div>
  );
}
