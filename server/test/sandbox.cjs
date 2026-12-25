const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const sandbox = require("../src/sandbox");
test("isolated sample sessions, CRM permissions, transfers and project handoff", async (t) => {
  const server = sandbox().listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const id = randomUUID();
  async function call(path, body, view = "admin", status = 200, key = id) {
    const res = await fetch(
      "http://127.0.0.1:" + server.address().port + "/" + path,
      {
        method: body
          ? path.startsWith("enquiries/") && !path.endsWith("notes")
            ? "PATCH"
            : "POST"
          : "GET",
        headers: {
          "X-AD-Demo": key,
          "X-AD-View": view,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      },
    );
    const data = await res.json();
    assert.equal(res.status, status, JSON.stringify(data).slice(0, 130));
    return data;
  }
  await call("team", null, "admin", 401, "bad");
  const lead = {
    full_name: "Local User",
    email: "user@example.test",
    company_name: "",
    phone: "",
    project_details: "Test",
    service: "Reports",
  };
  await call("enquiries", lead);
  const r = (await call("enquiries?search=Local")).enquiries[0];
  assert.equal(
    (await call("enquiries?search=Local", null, "admin", 200, randomUUID()))
      .count,
    0,
  );
  const [a, b] = (await call("team")).team;
  const route = "enquiries/" + r.id + "/";
  await call(route + "assignment", { owner: a.user_id });
  await call(route + "notes", { note: "Private" });
  await call(route + "follow-up", {
    action: "schedule",
    at: "2027-01-12T15:00:00+05:30",
    purpose: "Review",
    notes: "Private",
  });
  const scoped = await call("enquiries", null, a.user_id);
  assert(
    scoped.enquiries.every(
      (l) => l.assigned_to === a.user_id && !("follow_up_notes" in l),
    ),
  );
  await call(route + "notes", null, a.user_id, 403);
  await call("enquiries", null, "client", 403);
  await call("projects", null, a.user_id, 403);
  await call(route + "status", { status: "Lost" }, a.user_id, 403);
  await call("team", {
    action: "deactivate",
    id: a.user_id,
    target: b.user_id,
  });
  await call("enquiries", null, a.user_id, 403);
  assert.equal(
    (await call(route + "events")).events[0].activity,
    "Lead reassigned",
  );
  await call("team", { action: "activate", id: a.user_id });
  assert.equal((await call("enquiries", null, a.user_id)).count, 0);
  const project = (await call("projects")).projects[0].id;
  await call(route + "status", { status: "Converted" });
  await call("projects", {
    action: "create",
    lead: r.id,
    name: "New client",
    due: "2028-12-12",
  });
  const clientView = "client:" + r.id;
  const visible = await call("projects", null, clientView);
  assert.equal(visible.projects.length, 1);
  assert.equal(visible.projects[0].name, "New client");
  assert.equal((await call("projects", null, "client")).projects.length, 1);
  await call(
    "projects",
    { project, action: "ticket", title: "Test", text: "Wrong client" },
    clientView,
    403,
  );
  await call(
    "projects",
    { project, action: "invoice", title: "Bill", amount: 20 },
    "client",
    403,
  );
  await call(
    "projects",
    {
      project,
      action: "review",
      index: 1,
      state: "Changes requested",
      comment: "Wider chart",
    },
    "client",
  );
  await call("projects", { project, action: "review", index: 1 });
  await call(
    "projects",
    { project, action: "review", index: 1, state: "Approved" },
    "client",
  );
  await call(
    "projects",
    { project, action: "ticket", title: "Question", text: "Due?" },
    "client",
  );
  await call("projects", {
    project,
    action: "file",
    title: "Handover",
    text: "Test document",
  });
  await call("projects", {
    project,
    action: "invoice",
    title: "Delivery",
    amount: 500,
  });
  const shared = (await call("projects", null, "client")).projects[0];
  assert.equal(shared.files[0].text, "Test document");
  const bill = { project, action: "paid", id: shared.invoices[0].id };
  await call("projects", bill, "client", 403);
  await call("projects", bill);
  assert.equal(
    (await call("projects", null, "client")).projects[0].invoices[0].paid,
    true,
  );
  const ticket = (await call("projects")).tickets[0];
  await call("projects", {
    project,
    action: "reply",
    id: ticket.id,
    text: "Friday",
  });
  assert.equal(
    (await call("projects", null, "client")).tickets[0].messages[1].text,
    "Friday",
  );
});
