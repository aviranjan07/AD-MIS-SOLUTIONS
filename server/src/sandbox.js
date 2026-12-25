// Synthetic workspace only. No database, credentials or external providers.
const express = require("express");
const { randomUUID } = require("node:crypto");
const { list, report, csv, day } = require("./services/crm");
const statuses = ["New", "Contacted", "In Progress", "Converted", "Lost"];
const now = () => new Date().toISOString();
const offset = (n) => new Date(Date.now() + 86400000 * n).toISOString();
const admin = "admin@example.test";
function seed() {
  const staff = ["Asha Rao", "Ishan Sen", "Dev Shah"].map((name, i) => ({
    name,
    user_id: randomUUID(),
    email: name.split(" ")[0].toLowerCase() + "@example.test",
    team: ["Reporting", "Web", "Automation"][i],
    active: true,
  }));
  const leads = Array.from({ length: 28 }, (_, i) => {
    const date = day(offset((i % 12) - 3));
    const due = i % 5 < 3 ? date : null;
    return {
      id: randomUUID(),
      full_name:
        ["Mira", "Arun", "Riya", "Rohan", "Sam", "Tara", "Aditi"][i % 7] +
        " " +
        ["Das", "Malik", "Ray", "Bose"][Math.floor(i / 7)],
      company_name:
        ["Cedar", "Mosaic", "Indigo", "Northstar"][i % 4] + " Studio",
      service: ["Reporting", "Web Development", "Automation"][i % 3],
      email: "lead" + i + "@example.test",
      phone: "",
      budget: "Scope review",
      project_details: "Discuss a proposal and confirm delivery milestones.",
      created_at: offset(-i * 3),
      source: ["Referral", "Website", "Campaign"][i % 3],
      status: statuses[i % 5],
      assigned_to: staff[i % 4]?.user_id || null,
      follow_up_date: due,
      follow_up_at: due ? due + "T16:00:00+05:30" : null,
      follow_up_status: due ? "Scheduled" : null,
      follow_up_purpose: due ? "Review proposal" : null,
    };
  });
  return {
    staff,
    leads,
    history: [],
    notes: [],
    events: [],
    tickets: [],
    projects: [
      {
        id: randomUUID(),
        clientId: "cedar",
        company: "Cedar Studio",
        name: "Cedar · Operations report",
        due: day(offset(10)),
        milestones: [
          { name: "Requirements", state: "Approved" },
          { name: "Dashboard review", state: "For review" },
          { name: "Handover", state: "In progress" },
        ],
        files: [
          {
            title: "Reporting brief",
            text: "Weekly sales, returns and net revenue by region. Review the totals against the source ledger before sign-off.",
          },
        ],
        invoices: [
          { id: randomUUID(), title: "Discovery", amount: 12000, paid: true },
          {
            id: randomUUID(),
            title: "Report design",
            amount: 18000,
            paid: false,
          },
        ],
      },
    ],
  };
}
function check(value, message = "Check the submitted fields.", code = 400) {
  if (!value) throw Object.assign(new Error(message), { status: code });
}
function field(value, max = 120, optional = false) {
  check(
    typeof value === "string" &&
      value.length <= max &&
      (optional || value.trim()),
  );
  return value.trim();
}
function email(value) {
  const result = field(value, 254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result), "Enter a valid email.");
  return result;
}
function date(value) {
  check(
    typeof value === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().startsWith(value),
  );
  return value;
}
function record(items, id) {
  const item = items.find((r) => r.id === id);
  check(item, "Record unavailable.", 404);
  return item;
}
function push(items, value) {
  check(
    items.length < 500,
    "Workspace limit reached. Reset this sample workspace.",
    409,
  );
  items.unshift({ id: randomUUID(), ...value });
}
function event(s, r, activity, previous, current_value) {
  push(s.events, {
    enquiry_id: r.id,
    actor: s.actor || admin,
    happened_at: now(),
    activity,
    previous,
    current_value,
  });
}
function assign(s, r, target) {
  check(
    target === null || s.staff.some((m) => m.user_id === target && m.active),
    "Select an active employee.",
  );
  if (r.assigned_to === target) return;
  event(
    s,
    r,
    target
      ? r.assigned_to
        ? "Lead reassigned"
        : "Lead assigned"
      : "Lead unassigned",
    { assigned_to: r.assigned_to },
    { assigned_to: target },
  );
  Object.assign(r, {
    assigned_to: target,
    assigned_by: s.actor || admin,
    assigned_at: now(),
  });
}
function followup(s, r, b) {
  const pick = () =>
    Object.fromEntries(
      Object.entries(r).filter(([k]) => k.startsWith("follow_up_")),
    );
  const previous = pick();
  let action;
  if (b.action === "schedule") {
    check(
      typeof b.at === "string" &&
        /^\d{4}-\d\d-\d\dT\d\d:\d\d:00\+05:30$/.test(b.at) &&
        Number.isFinite(Date.parse(b.at)),
    );
    date(b.at.slice(0, 10));
    action = r.follow_up_date ? "rescheduled" : "scheduled";
    Object.assign(r, {
      follow_up_date: day(b.at),
      follow_up_at: b.at,
      follow_up_purpose: field(b.purpose, 200),
      follow_up_notes: field(b.notes || "", 2000, true),
      follow_up_status: "Scheduled",
    });
  } else {
    check(
      r.follow_up_date && ["complete", "cancel"].includes(b.action),
      "No pending appointment.",
    );
    action = b.action === "complete" ? "completed" : "cancelled";
    r.follow_up_status = b.action === "complete" ? "Completed" : "Cancelled";
    r.follow_up_date = null;
  }
  if (JSON.stringify(previous) !== JSON.stringify(pick()))
    event(s, r, "Follow-up " + action, previous, pick());
}
function team(s, b) {
  const member = s.staff.find((m) => m.user_id === b.id);
  if (b.action === "save") {
    const profile = {
      name: field(b.name),
      team: field(b.team),
      email: email(b.email),
    };
    check(
      !s.staff.some((m) => m !== member && m.email === profile.email) &&
        profile.email !== admin,
      "Email already in use.",
    );
    if (b.id) {
      check(member);
      Object.assign(member, profile);
    } else {
      check(s.staff.length < 100);
      s.staff.push({ ...profile, active: true, user_id: randomUUID() });
    }
  } else {
    check(member && ["activate", "deactivate", "transfer"].includes(b.action));
    if (b.action !== "activate") {
      check(member.user_id !== b.target);
      for (const r of s.leads.filter((l) => l.assigned_to === member.user_id))
        assign(s, r, b.target || null);
    }
    if (b.action !== "transfer") member.active = b.action === "activate";
  }
}
function project(s, b, client) {
  const p = record(s.projects, b.project);
  if (b.action === "ticket") {
    push(s.tickets, {
      project: p.id,
      title: field(b.title),
      closed: false,
      messages: [{ text: field(b.text, 2000), client, at: now() }],
    });
  } else if (["reply", "toggle"].includes(b.action)) {
    const t = record(s.tickets, b.id);
    check(t.project === p.id);
    if (b.action === "toggle") t.closed = !t.closed;
    else {
      check(!t.closed && t.messages.length < 100);
      t.messages.push({ text: field(b.text, 2000), client, at: now() });
    }
  } else if (b.action === "review") {
    const item = p.milestones[b.index];
    check(Number.isInteger(b.index) && item);
    if (client) {
      check(
        item.state === "For review" &&
          ["Approved", "Changes requested"].includes(b.state),
      );
      item.comment = b.state === "Approved" ? "" : field(b.comment, 500);
      item.state = b.state;
    } else {
      check(["In progress", "Changes requested"].includes(item.state));
      item.state = "For review";
    }
  } else {
    check(!client, "Admin access required.", 403);
    if (b.action === "file")
      push(p.files, { title: field(b.title), text: field(b.text, 4000) });
    else if (b.action === "invoice") {
      check(
        Number.isSafeInteger(b.amount) && b.amount > 0 && b.amount <= 10000000,
      );
      push(p.invoices, {
        title: field(b.title),
        amount: b.amount,
        paid: false,
      });
    } else if (b.action === "paid") record(p.invoices, b.id).paid = true;
    else if (b.action === "milestone")
      p.milestones.push({ name: field(b.name), state: "In progress" });
    else check(false);
  }
}
module.exports = function sandbox({ protectedMode = false } = {}) {
  const app = express();
  const spaces = new Map();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    check(["GET", "POST", "PATCH", "DELETE"].includes(req.method));
    const portal = protectedMode ? req.portal : null;
    if (protectedMode) check(portal);
    const key = portal ? portal.key : req.get("X-AD-Demo");
    check(/^[a-f0-9-]{36}$/.test(key || ""), "Invalid sandbox session.", 401);
    const time = Date.now();
    for (const [id, x] of spaces) if (x.expires < time) spaces.delete(id);
    if (!spaces.has(key)) {
      check(spaces.size < 64, "Sample server is busy.", 503);
      const data = seed();
      if (portal) {
        data.staff[1].team = "Reporting";
        data.staff.forEach((m, i) => (m.fixtureIndex = i));
        data.projects.push({
          id: randomUUID(),
          clientId: "north",
          name: "Northern launch",
          company: "North Studio",
          due: day(offset(7)),
          milestones: [],
          files: [],
          invoices: [],
        });
      }
      spaces.set(key, { data });
    }
    const space = spaces.get(key);
    space.expires = time + 7200000;
    let role = req.get("X-AD-View");
    if (portal) {
      const { actor, can } = portal;
      const own = space.data.staff.find(
        (m) => m.fixtureIndex === actor.staff && m.active,
      );
      const manager = can("crm.team");
      const projectRead = can("projects.summary");
      const scope = space.data.staff.filter(
        (m) => m.active && m.team === actor.department,
      );
      req.scope = manager ? scope.map((m) => m.user_id) : null;
      if (can("crm.manage")) role = "admin";
      else if (manager) role = "manager";
      else if (can("projects.own") && actor.clientId)
        role = "client:" + actor.clientId;
      else if (can("crm.own") && own) role = own.user_id;
      else check(false, "No linked workspace membership.", 403);
      req.summary = projectRead;
    }
    const clientId =
      role === "client"
        ? "cedar"
        : role?.startsWith("client:")
          ? role.slice(7)
          : null;
    const employee = space.data.staff.find(
      (m) => m.user_id === role && m.active,
    );
    check(
      req.scope ||
        employee ||
        role === "admin" ||
        (clientId && space.data.projects.some((p) => p.clientId === clientId)),
      "Inactive preview.",
      403,
    );
    req.clientId = clientId;
    req.space = space;
    req.employee = employee;
    req.admin = role === "admin";
    // Mutations commit only after all validation (including bulk transfers).
    req.s = req.method === "GET" ? space.data : structuredClone(space.data);
    if (portal) req.s.actor = portal.actor.email;
    req.done = (data = {}) => {
      if (req.method !== "GET") {
        check(
          JSON.stringify(req.s).length < 1000000,
          "Sample workspace full.",
          409,
        );
        space.data = req.s;
        if (portal) portal.activity("Updated " + req.path.split("/").at(-1));
      }
      res.json({ success: true, ...data });
    };
    next();
  });
  app.get("/health", (req, res) => res.json({ success: true }));
  app.delete("/reset", (req) => {
    check(req.admin, "Admin only.", 403);
    req.s = seed();
    req.done();
  });
  app.get("/projects", (req) => {
    if (req.summary) {
      const projects = req.s.projects
        .filter(
          (p) => p.clientId === "cedar" && req.employee.fixtureIndex === 0,
        )
        .map(({ name, due }) => ({ name, due }));
      return req.done({ projects });
    }
    check(!req.scope, "Project access denied.", 403);
    check(!req.employee, "Client or admin only.", 403);
    const projects = req.s.projects.filter(
      (p) => req.admin || p.clientId === req.clientId,
    );
    const tickets = req.s.tickets.filter((t) =>
      projects.some((p) => t.project === p.id),
    );
    req.done({ projects, tickets });
  });
  app.post("/projects", (req) => {
    check(!req.scope);
    check(!req.employee, "Client or admin only.", 403);
    const b = req.body;
    if (b.action === "create") {
      check(req.admin, "Admin only.", 403);
      const lead = b.lead ? record(req.s.leads, b.lead) : null;
      check(!lead || lead.status === "Converted", "Choose a converted lead.");
      const clientId = lead?.id || "cedar";
      const company = lead?.company_name || lead?.full_name || "Cedar Studio";
      push(req.s.projects, {
        clientId,
        company,
        name: field(b.name),
        due: date(b.due),
        milestones: [],
        files: [],
        invoices: [],
      });
    } else {
      check(
        req.admin ||
          record(req.s.projects, b.project).clientId === req.clientId,
        "Project access denied.",
        403,
      );
      project(req.s, b, !req.admin);
    }
    req.done();
  });
  app.use((req, res, next) => {
    check(req.admin || req.scope || req.employee, "CRM access denied.", 403);
    next();
  });
  app.get("/enquiries", (req, res) => {
    const q = req.query,
      s = req.s;
    check(
      Object.values(q).every((x) => typeof x === "string" && x.length <= 300) &&
        (!q.from || !q.to || q.from <= q.to),
    );
    const staff = req.admin
      ? s.staff
      : req.scope
        ? s.staff.filter((m) => req.scope.includes(m.user_id))
        : [req.employee];
    const rows = s.leads
      .filter(
        (r) =>
          req.admin ||
          (req.scope
            ? req.scope.includes(r.assigned_to)
            : r.assigned_to === req.employee.user_id),
      )
      .map((r) => {
        const row = {
          ...r,
          owner:
            staff.find((m) => m.user_id === r.assigned_to)?.email ||
            "Unassigned",
        };
        if (!req.admin) {
          if (!req.scope) delete row.follow_up_notes;
          delete row.assigned_by;
        }
        return row;
      });
    const result = list(rows, q, req.employee?.user_id || "admin");
    if (q.export === "csv")
      return res.attachment("leads.csv").send(csv(result.enquiries));
    if (q.analytics === "1")
      result.analytics = report(
        rows.filter(
          (r) =>
            (!q.from || day(r.created_at) >= q.from) &&
            (!q.to || day(r.created_at) <= q.to),
        ),
      );
    req.done({
      ...result,
      admin: req.admin,
      teamActions: Boolean(req.scope),
      staff: staff.filter((m) => m.active),
    });
  });
  app.use((req, res, next) => {
    if (req.scope) {
      if (req.method === "GET" && req.path === "/team") {
        return req.done({
          team: req.s.staff
            .filter((m) => req.scope.includes(m.user_id))
            .map(({ name, user_id, team }) => ({
              name,
              user_id,
              team,
              count: req.s.leads.filter((l) => l.assigned_to === user_id)
                .length,
            })),
        });
      }
      const match = /^\/enquiries\/([a-f0-9-]+)\/(assignment|follow-up)$/.exec(
        req.path,
      );
      check(
        req.method === "PATCH" &&
          match &&
          req.scope.includes(record(req.s.leads, match[1]).assigned_to),
        "Team access required.",
        403,
      );
      if (match[2] === "assignment")
        check(req.scope.includes(req.body.owner), "Team access required.", 403);
      return next();
    }
    check(req.admin, "Admin only.", 403);
    next();
  });
  app.get("/team", (req) =>
    req.done({
      team: req.s.staff.map((m) => ({
        ...m,
        count: req.s.leads.filter((l) => l.assigned_to === m.user_id).length,
      })),
    }),
  );
  app.post("/team", (req) => {
    team(req.s, req.body);
    req.done();
  });
  app.post("/enquiries", (req) => {
    const b = req.body;
    push(req.s.leads, {
      full_name: field(b.full_name),
      email: email(b.email),
      company_name: field(b.company_name, 150, true),
      phone: field(b.phone, 30, true),
      service: field(b.service),
      project_details: field(b.project_details, 2000),
      status: "New",
      assigned_to: null,
      created_at: now(),
      source: "Manual entry",
    });
    req.done();
  });
  app.get("/enquiries/:id/:kind", (req) => {
    const { id, kind } = req.params;
    check(["history", "notes", "events"].includes(kind));
    record(req.s.leads, id);
    req.done({ [kind]: req.s[kind].filter((x) => x.enquiry_id === id) });
  });
  app.post("/enquiries/:id/notes", (req) => {
    const r = record(req.s.leads, req.params.id);
    push(req.s.notes, {
      enquiry_id: r.id,
      note: field(req.body.note, 2000),
      created_by_email: req.s.actor || admin,
      created_at: now(),
    });
    req.done({ note: req.s.notes[0] });
  });
  app.patch("/enquiries/:id/:kind", (req) => {
    const { kind, id } = req.params,
      s = req.s,
      r = record(s.leads, id),
      b = req.body;
    if (kind === "status") {
      check(statuses.includes(b.status));
      if (b.status !== r.status)
        push(s.history, {
          enquiry_id: id,
          old_status: r.status,
          new_status: b.status,
          changed_by_email: s.actor || admin,
          changed_at: now(),
        });
      r.status = b.status;
    } else if (kind === "assignment") assign(s, r, b.owner);
    else if (kind === "follow-up") followup(s, r, b);
    else check(false);
    if (req.scope) {
      const row = { ...r };
      delete row.assigned_by;
      return req.done({ enquiry: row });
    }
    req.done({ enquiry: r });
  });
  app.use((req, res) =>
    res.status(404).json({ success: false, message: "Unknown demo route." }),
  );
  app.use((error, req, res, next) =>
    res.status(error.status || 500).json({
      success: false,
      message:
        error.status && !error.type
          ? error.message
          : "Unable to process sample data.",
    }),
  );
  return app;
};
