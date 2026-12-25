const test = require("node:test");
const assert = require("node:assert/strict");
const demo = require("../src/access/demo");
const live = require("../src/access/live");
const express = require("express");
const { once } = require("node:events");
async function serve(t, app) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  return "http://127.0.0.1:" + server.address().port;
}
test("verified Supabase identity and server-controlled access only", async (t) => {
  const app = express();
  let user = {
    id: "u",
    email: "admin@example.test",
    email_confirmed_at: "2026-01-01",
    user_metadata: { role: "super_admin" },
  };
  app.use(
    live({
      adminEmails: [user.email],
      auth: {
        async getUser(token) {
          return token === "valid" ? { data: { user } } : { error: true };
        },
      },
    }),
  );
  const base = await serve(t, app);
  const me = (token = "valid") =>
    fetch(base + "/me?role=super_admin", {
      headers: { authorization: "Bearer " + token, role: "super_admin" },
    });
  assert.equal((await me("invalid")).status, 401);
  assert.equal((await (await me()).json()).profile.role, "admin");
  user.app_metadata = { adsolutions: { role: "employee", active: false } };
  assert.equal((await me()).status, 403);
  user.email = "ordinary@example.test";
  user.app_metadata = {};
  assert.equal((await me()).status, 403);
  for (const role of [
    "client",
    "manager",
    "student",
    "employee",
    "super_admin",
    "admin",
  ]) {
    user.app_metadata.adsolutions = { role, active: true };
    assert.equal((await (await me()).json()).profile.role, role);
  }
  user.app_metadata.adsolutions.role = "constructor";
  assert.equal((await me()).status, 403);
});
test("six isolated demo roles and expiring, revocable sessions", async (t) => {
  let time = Date.now();
  const base = await serve(t, demo({ clock: () => time, ttl: 60000 }));
  const jar = {};
  async function call(
    path,
    body,
    status = 200,
    method = body ? "POST" : "GET",
  ) {
    const r = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-AD-Portal": "1",
        "X-AD-View": "admin",
        "X-AD-Demo": "11111111-1111-4111-8111-111111111111",
        cookie: Object.entries(jar)
          .map(([k, v]) => k + "=" + v)
          .join("; "),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const value of r.headers.getSetCookie()) {
      const [k, v] = value.split(";")[0].split("=");
      jar[k] = v;
      assert.match(value, /HttpOnly/);
    }
    const data = await r.json();
    assert.equal(
      r.status,
      status,
      path + " " + JSON.stringify(data).slice(0, 140),
    );
    return data;
  }
  async function login(name, status = 200) {
    const { code } = await call("/examples");
    const data = await call(
      "/login",
      { email: name + "@example.test", code, role: "super_admin" },
      status,
    );
    return data.profile;
  }
  const logout = () => call("/logout", {});
  await call("/me", null, 401);
  await call("/examples");
  await call("/login", { email: "sia@example.test", code: "incorrect" }, 401);
  await login("inactive", 403);
  const admin = await login("arjun");
  assert.equal(admin.home, "/admin");
  const people = (await call("/users")).users;
  const top = people.find((u) => u.role === "super_admin");
  const invite = {
    action: "invite",
    email: "test@example.test",
    name: "Test User",
    role: "student",
  };
  for (const role of ["admin", "super_admin", "unknown"])
    await call("/users", { ...invite, role }, 403);
  for (const action of ["disable", "reset", "edit"])
    await call("/users", { ...invite, action, id: top.id }, 403);
  const u = (await call("/users", invite)).user;
  assert.equal(u.invitation, "Pending");
  await call(
    "/users",
    { ...invite, action: "edit", role: "super_admin", id: u.id },
    403,
  );
  await call("/users", { action: "disable", id: u.id });
  await call("/users", { action: "reset", id: u.id }, 400);
  await call("/users", { action: "enable", id: u.id });
  await call("/users", { action: "reset", id: u.id });
  await call("/settings", { notice: "unauthorized" }, 403);
  const all = (await call("/modules/enquiries")).enquiries;
  const projects = (await call("/modules/projects")).projects;
  await logout();
  await call("/me", null, 401);
  assert.equal((await login("meera")).home, "/manager");
  const team = (await call("/modules/team")).team;
  assert.equal(team.length, 2);
  const teamLeads = (await call("/modules/enquiries")).enquiries;
  assert(
    teamLeads.length > 0 &&
      teamLeads.every((r) => team.some((m) => m.user_id === r.assigned_to)),
  );
  const other = all.find(
    (r) => r.assigned_to && !team.some((m) => m.user_id === r.assigned_to),
  );
  const assigned = teamLeads[0];
  const path = (id) => "/modules/enquiries/" + id;
  await call(
    path(assigned.id) + "/assignment",
    { owner: other.assigned_to },
    403,
    "PATCH",
  );
  await call(
    path(assigned.id) + "/assignment",
    { owner: team[1].user_id },
    200,
    "PATCH",
  );
  await call(path(other.id) + "/follow-up", { action: "cancel" }, 403, "PATCH");
  await call(
    path(assigned.id) + "/follow-up",
    { action: "schedule", at: "2027-04-02T16:00:00+05:30", purpose: "Call" },
    200,
    "PATCH",
  );
  await call("/users", null, 403);
  await logout();
  assert.equal((await login("asha")).home, "/employee");
  const own = await call("/modules/enquiries?role=admin");
  assert(
    own.enquiries.length > 0 &&
      own.enquiries.every(
        (r) => r.assigned_to === team[0].user_id && !("follow_up_notes" in r),
      ),
  );
  await call(path(assigned.id) + "/notes", null, 403);
  await call("/modules/team", null, 403);
  await call("/users", invite, 403);
  assert.deepEqual(
    Object.keys((await call("/modules/projects")).projects[0]).sort(),
    ["due", "name"],
  );
  await logout();
  assert.equal((await login("cedar")).home, "/client");
  assert.deepEqual(
    (await call("/modules/projects?account=north")).projects.map(
      (p) => p.clientId,
    ),
    ["cedar"],
  );
  await call(
    "/modules/projects",
    { action: "ticket", project: projects[1].id, title: "Test", text: "Test" },
    403,
  );
  await call("/modules/enquiries", null, 403);
  await logout();
  assert.equal((await login("sam")).home, "/student");
  await call("/learning", {
    id: "sheets",
    record: { done: 1, notes: { 0: "private" } },
  });
  await call("/modules/projects", null, 403);
  await logout();
  await login("nora");
  assert.deepEqual((await call("/me?user=sam")).records, {});
  await logout();
  assert.equal((await login("sia")).home, "/super-admin");
  await call("/users", {
    ...invite,
    email: "admin2@example.test",
    role: "admin",
  });
  await call("/users", { action: "disable", id: top.id }, 403);
  await call("/settings", { notice: "Updated" });
  assert((await call("/audit")).entries.length > 0);
  time += 60001;
  await call("/me", null, 401);
  await call("/users", null, 401);
});
