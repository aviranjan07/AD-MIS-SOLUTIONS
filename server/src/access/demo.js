// Local Vite only. No shared credentials, database client, email provider or outbound requests.
const express = require("express");
const { randomUUID, randomBytes, createHash } = require("node:crypto");
const { roles, describe, can, manageable } = require("./policy");
const sandbox = require("../sandbox");
const token = () => randomBytes(32).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const now = () => new Date().toISOString();
const lessonIds = ["sheets", "reports", "automation", "react"];
const check = (condition, message = "Access denied.", status = 403) => {
  if (!condition) throw Object.assign(Error(message), { status });
};
const text = (value, max = 90) => {
  check(
    typeof value === "string" && value.trim() && value.length <= max,
    "Check the required fields.",
    400,
  );
  return value.trim();
};
function createLab() {
  const people = [
    ["super_admin", "Sia Patel"],
    ["admin", "Arjun Shah"],
    ["manager", "Meera Das"],
    ["employee", "Asha Rao"],
    ["client", "Cedar Studio"],
    ["student", "Sam Roy"],
    ["employee", "Dev Shah"],
    ["client", "North Studio"],
    ["student", "Nora Lee"],
    ["employee", "Inactive Demo"],
  ];
  return {
    key: randomUUID(),
    users: people.map(([role, name], i) => ({
      id: randomUUID(),
      name,
      email: name.split(" ")[0].toLowerCase() + "@example.test",
      role,
      department: i === 6 ? "Automation" : "Reporting",
      active: i !== 9,
      created: now(),
      invitation: "Accepted",
      lastLogin: null,
      fixture: true,
      staff: i === 3 ? 0 : i === 6 ? 2 : null,
      clientId: i === 4 ? "cedar" : i === 7 ? "north" : null,
      records: {},
      activity: [],
      read: 0,
    })),
    audit: [],
    settings: { notice: "Welcome to your ADSolutions workspace." },
    courses: lessonIds.slice(),
  };
}
function log(lab, user, message) {
  const entry = { at: now(), actor: user.email, message };
  lab.audit = [entry, ...lab.audit].slice(0, 200);
  user.activity = [entry, ...user.activity].slice(0, 40);
  user.read = 0;
}
function summary(user, actor) {
  const {
    id,
    name,
    email,
    role,
    department,
    created,
    lastLogin,
    active,
    invitation,
    activity,
  } = user;
  return {
    id,
    name,
    email,
    role,
    department,
    created,
    lastLogin,
    active,
    invitation,
    activity,
    editable: id !== actor.id && manageable(actor, role),
  };
}
function cookie(req, key) {
  return (req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(key + "="))
    ?.slice(key.length + 1);
}
const options = { path: "/api/role-demo", httpOnly: true, sameSite: "strict" };
module.exports = function demo({ clock = Date.now, ttl = 30 * 60000 } = {}) {
  const app = express();
  const labs = new Map();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "24kb" }));
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    check(
      req.get("X-AD-Portal") === "1" &&
        (!req.get("origin") ||
          new URL(req.get("origin")).host === req.get("host")),
    );
    const time = clock();
    for (const [key, lab] of labs) if (lab.expires <= time) labs.delete(key);
    let key = cookie(req, "ad_lab");
    if (!labs.has(key)) {
      check(req.path === "/examples", "Session expired.", 401);
      check(labs.size < 40, "Preview capacity reached.", 503);
      key = token();
      labs.set(key, createLab());
      res.cookie("ad_lab", key, options);
    }
    req.lab = labs.get(key);
    req.lab.expires = time + 7200000;
    next();
  });
  // Issue a single-use synthetic challenge bound to this browser's isolated lab.
  app.get("/examples", (req, res) => {
    const code = token().slice(0, 12);
    req.lab.challenge = { hash: digest(code), expires: clock() + 300000 };
    res.json({
      code,
      examples: req.lab.users
        .filter((u) => u.fixture)
        .map((u) => ({
          email: u.email,
          label: roles[u.role].label,
          name: u.name,
          active: u.active,
        })),
    });
  });
  app.post("/login", (req, res) => {
    const lab = req.lab;
    const challenge = lab.challenge;
    delete lab.challenge;
    const user = lab.users.find(
      (u) => u.fixture && u.email === req.body?.email,
    );
    check(
      user &&
        challenge?.expires > clock() &&
        typeof req.body?.code === "string" &&
        digest(req.body.code) === challenge.hash,
      "Invalid or expired sample code.",
      401,
    );
    check(user.active, "This sample account is inactive.");
    const secret = token();
    lab.session = { hash: digest(secret), id: user.id, expires: clock() + ttl };
    user.lastLogin = now();
    log(lab, user, "Signed in");
    res.cookie("ad_demo", secret, options);
    res.json({ profile: describe(user) });
  });
  app.post("/logout", (req, res) => {
    const { session } = req.lab;
    if (session?.hash === digest(cookie(req, "ad_demo") || ""))
      delete req.lab.session;
    res.clearCookie("ad_demo", options);
    res.json({ success: true });
  });
  app.use((req, res, next) => {
    const { session, users } = req.lab;
    check(
      session &&
        session.expires > clock() &&
        session.hash === digest(cookie(req, "ad_demo") || ""),
      "Session expired.",
      401,
    );
    const actor = users.find((u) => u.id === session.id);
    check(actor?.active, "This account is disabled.");
    req.actor = actor;
    next();
  });
  app.get("/me", ({ actor, lab }, res) => {
    res.json({
      profile: describe(actor),
      demo: true,
      activity: actor.activity,
      settings: lab.settings,
      unread: !actor.read,
      records: actor.records,
      courses: lab.courses,
      expires: lab.session.expires,
      counts: {
        ...(can(actor, "users")
          ? {
              Accounts: lab.users.length,
              Active: lab.users.filter((u) => u.active).length,
              Pending: lab.users.filter((u) => u.invitation === "Pending")
                .length,
            }
          : {}),
        ...(can(actor, "courses.own")
          ? {
              Enrolled: Object.keys(actor.records).length,
              Completed: Object.values(actor.records).filter((r) => r.completed)
                .length,
            }
          : {}),
        Actions: actor.activity.length,
      },
    });
  });
  app.post("/read", ({ actor }, res) => {
    actor.read = 1;
    res.json({ success: true });
  });
  app.post("/profile", ({ actor, lab, body }, res) => {
    actor.name = text(body.name);
    log(lab, actor, "Updated profile");
    res.json({ profile: describe(actor) });
  });
  app.get("/audit", ({ lab, actor }, res) => {
    check(can(actor, "audit"));
    res.json({ entries: lab.audit });
  });
  app.post("/settings", ({ lab, actor, body }, res) => {
    check(can(actor, "settings"));
    lab.settings.notice = text(body.notice, 240);
    log(lab, actor, "Changed workspace announcement");
    res.json(lab.settings);
  });
  app.get("/users", ({ lab, actor }, res) => {
    check(can(actor, "users"));
    res.json({ users: lab.users.map((u) => summary(u, actor)) });
  });
  app.post("/users", ({ lab, actor, body: b }, res) => {
    check(can(actor, "users"));
    let user = lab.users.find((u) => u.id === b.id);
    if (b.action !== "invite")
      check(user && user !== actor && manageable(actor, user.role));
    if (["invite", "edit"].includes(b.action)) {
      check(manageable(actor, b.role));
      const email = text(b.email, 254).toLowerCase();
      check(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
        "Enter a valid email.",
        400,
      );
      check(
        !lab.users.some(
          (u) => u.email === email && (b.action === "invite" || u !== user),
        ),
        "Email already exists.",
        409,
      );
      const fields = {
        email,
        name: text(b.name),
        role: b.role,
        department: text(b.department || "General"),
      };
      if (b.action === "invite") {
        check(lab.users.length < 100, "Sample directory is full.", 409);
        user = {
          ...fields,
          id: randomUUID(),
          created: now(),
          lastLogin: null,
          active: true,
          invitation: "Pending",
          activity: [],
          records: {},
        };
        lab.users.unshift(user);
      } else Object.assign(user, fields);
    } else if (b.action === "reset") {
      check(user.active, "Activate this account first.", 400);
      user.invitation = "Reset requested";
    } else if (["enable", "disable"].includes(b.action)) {
      user.active = b.action === "enable";
    } else check(false, "Unknown action.", 400);
    log(lab, actor, b.action + " · " + user.email);
    user.activity.unshift({
      at: now(),
      message: b.action + " by administrator",
    });
    user.activity.length = Math.min(user.activity.length, 40);
    user.read = 0;
    res.json({ user: summary(user, actor) });
  });
  app.post("/catalog", ({ actor, lab, body }, res) => {
    check(can(actor, "courses.manage"));
    check(lessonIds.includes(body.id), "Invalid course.", 400);
    lab.courses = lab.courses.includes(body.id)
      ? lab.courses.filter((id) => id !== body.id)
      : [...lab.courses, body.id];
    log(lab, actor, "Updated course availability · " + body.id);
    res.json({ courses: lab.courses });
  });
  app.post("/learning", ({ actor, lab, body }, res) => {
    check(can(actor, "courses.own") || can(actor, "courses.manage"));
    const { id, record } = body;
    check(lab.courses.includes(id));
    if (!record) delete actor.records[id];
    else {
      check(
        Number.isInteger(record.done) &&
          record.done >= 0 &&
          record.done <= 3 &&
          record.done <= (actor.records[id]?.done || 0) + 1,
        "Invalid lesson progression.",
        400,
      );
      const notes = {};
      for (const k of [0, 1, 2]) {
        const value = record.notes?.[k] ?? "";
        check(
          typeof value === "string" && value.length <= 2000,
          "Invalid notes.",
          400,
        );
        notes[k] = value;
      }
      if (!actor.records[id] || record.done !== actor.records[id].done)
        log(lab, actor, "Learning · " + id + " · " + record.done + "/3");
      actor.records[id] = {
        done: record.done,
        notes,
        completed:
          record.done === 3 ? actor.records[id]?.completed || now() : null,
      };
    }
    res.json({ records: actor.records });
  });
  app.use(
    "/modules",
    (req, res, next) => {
      const { actor, lab } = req;
      // A distinct sandbox instance derives scope exclusively from the session.
      req.portal = {
        actor,
        key: lab.key,
        can: (key) => can(actor, key),
        activity: (message) => log(lab, actor, message),
      };
      next();
    },
    sandbox({ protectedMode: true }),
  );
  app.use((req, res) =>
    res.status(404).json({ message: "No sample operation here." }),
  );
  app.use((error, req, res, next) =>
    res
      .status(error.status || 500)
      .json({
        message:
          error.status && !error.type
            ? error.message
            : "Unable to process request.",
      }),
  );
  return app;
};
