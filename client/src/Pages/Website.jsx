import { useState } from "react";
import { consent, enabled, events, trafficSample } from "../services/traffic";
import { downloadText } from "../services/sample";
import "./workspace.css";
const date = (n) => new Date(n + 19800000).toISOString().slice(0, 10);
export default function Website({ embedded = false }) {
  const Container = embedded ? "section" : "main";
  const [on, setOn] = useState(enabled);
  const [rows, setRows] = useState(events);
  const [demo, setDemo] = useState(false);
  const [device, setDevice] = useState("");
  const [range, setRange] = useState(() => [
    date(Date.now() - 29 * 86400000),
    date(Date.now()),
  ]);
  const [sample] = useState(trafficSample);
  const [from, to] = range;
  const filtered = (demo ? sample : rows).filter(
    (r) =>
      (!from || date(r.at) >= from) &&
      (!to || date(r.at) <= to) &&
      (!device || r.device === device),
  );
  const visits = filtered.filter((r) => r.action === "View");
  const sessions = new Set(filtered.map((r) => r.session)).size;
  const conversions = new Set(
    filtered.filter((r) => r.action === "Enquiry").map((r) => r.session),
  ).size;
  const sections = [
    ["Pages viewed", visits, "page"],
    ["Daily views", visits, "day"],
    ["Device", visits, "device"],
    ["Traffic source", visits, "source"],
    ["Actions", filtered, "action"],
  ].map(([title, items, key]) => {
    const map = new Map();
    items.forEach((r) => {
      const value = key === "day" ? date(r.at) : r[key];
      map.set(value, 1 + (map.get(value) || 0));
    });
    return [
      title,
      [...map].sort(([a, n], [b, m]) =>
        key === "day" ? a.localeCompare(b) : m - n,
      ),
    ];
  });
  return (
    <Container className="board">
      <small>
        Acquisition / {demo ? "Synthetic sample" : "This browser only"}
      </small>
      <h1>Website analytics</h1>
      <p>
        Local measurement is optional. It records page categories, device class,
        source category and actions for up to 90 days or 2,000 events. A session
        is a browser tab. No form details or chat content are recorded.
      </p>
      <div className="row">
        <button
          onClick={() => {
            if (
              on &&
              !confirm(
                "Stop tracking and clear this browser’s website history?",
              )
            )
              return;
            try {
              consent(!on);
              setOn(!on);
              setRows(events());
            } catch {
              alert("Browser storage is unavailable.");
            }
          }}
        >
          {on ? "Stop and erase local data" : "Enable local measurement"}
        </button>
        <a href="/">Visit website</a>
        <button
          onClick={() => {
            setRows(events());
            setDemo(false);
          }}
        >
          Refresh local data
        </button>
        <button aria-pressed={demo} onClick={() => setDemo(!demo)}>
          {demo ? "Use local events" : "Explore sample data"}
        </button>
      </div>
      <section className="panel">
        <h2>
          {demo ? "Sample traffic · fictional" : "Local traffic · this browser"}
        </h2>
        <div className="row">
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              onClick={() =>
                setRange([
                  date(Date.now() - (n - 1) * 86400000),
                  date(Date.now()),
                ])
              }
            >
              {n} days
            </button>
          ))}
        </div>
        <div className="inputs">
          {["From", "To"].map((label, i) => (
            <label key={label}>
              {label} · IST
              <input
                type="date"
                value={range[i]}
                onChange={(e) =>
                  setRange(range.map((v, j) => (i === j ? e.target.value : v)))
                }
              />
            </label>
          ))}
          <label>
            Device
            <select value={device} onChange={(e) => setDevice(e.target.value)}>
              <option value="">All devices</option>
              {["Mobile", "Tablet", "Desktop"].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <button
            disabled={!filtered.length}
            onClick={() =>
              downloadText(
                "traffic.json",
                JSON.stringify(
                  {
                    source: demo ? "synthetic" : "browser",
                    from,
                    to,
                    device,
                    sessions,
                    conversions,
                    sections,
                  },
                  null,
                  2,
                ),
                "application/json",
              )
            }
          >
            Export summary
          </button>
        </div>
        {from && to && from > to ? (
          <p role="alert">Select an end date on or after the start.</p>
        ) : !filtered.length ? (
          <p>
            No events in this selection. Enable measurement and visit the site
            or explore the sample.
          </p>
        ) : (
          <>
            <div className="cards">
              {[
                ["Page views", visits.length],
                ["Sessions", sessions],
                ["Enquiring sessions", conversions],
                [
                  "Session conversion",
                  ((100 * conversions) / sessions).toFixed(1) + "%",
                ],
              ].map(([title, n]) => (
                <article key={title} className="metric">
                  <span>{title}</span>
                  <h2>{n}</h2>
                </article>
              ))}
            </div>
            <p>
              Conversion = sessions with a successful enquiry ÷ sessions with
              any event in the selection.
            </p>
            <div className="cards">
              {sections.map(([title, series]) => (
                <article key={title} className="panel">
                  <h3>{title}</h3>
                  {series.map(([k, n]) => (
                    <div className="traffic" key={k}>
                      <span>{k}</span>
                      <progress
                        max={Math.max(...series.map((r) => r[1]))}
                        value={n}
                      />
                      <b>{n}</b>
                    </div>
                  ))}
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </Container>
  );
}
