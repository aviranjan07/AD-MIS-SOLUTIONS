// Run from the repository root. No external requests or live Supabase session.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const test = require("node:test");
test("responsive lead list, timeline, scheduling and analytics", async (t) => {
  const { createServer } =
    await import("../../client/node_modules/vite/dist/node/index.js");
  const vite = await createServer({
    root: "client",
    configFile: false,
    envDir: false,
    server: { host: "127.0.0.1", port: 0 },
    define: {
      "import.meta.env.VITE_API_URL": JSON.stringify("http://mock.test"),
    },
    plugins: [
      {
        name: "synthetic-session",
        enforce: "pre",
        load(id) {
          if (id.endsWith("/services/supabase.js"))
            return `export const supabase={auth:{onAuthStateChange(fn){fn('INITIAL_SESSION',{user:{email:'admin@example.test',id:'admin'},access_token:'test'});return {data:{subscription:{unsubscribe(){}}}}}}}`;
        },
      },
    ],
  });
  t.after(() => vite.close());
  await vite.listen();
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 120));
  });
  const lead = {
    id: 1,
    full_name: "Synthetic lead",
    email: "customer@example.test",
    status: "New",
    created_at: new Date().toISOString(),
    service: "Reports",
    owner: "Unassigned",
    bucket: "None",
  };
  const stats = { total: 1, New: 1, recent: 1 };
  const series = [{ label: "Reports", total: 1, converted: 0 }];
  let legacy = false;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1") return route.continue();
    if (url.hostname !== "mock.test") return route.abort();
    if (url.pathname === "/api/access/me")
      return route.fulfill({
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
        },
        json: {
          profile: {
            id: "admin",
            email: "admin@example.test",
            name: "Sample",
            label: "Admin",
            home: "/admin",
            permissions: ["crm.manage"],
            routes: [["/admin", "Admin dashboard"]],
          },
        },
      });
    if (legacy && url.pathname === "/api/enquiries") {
      return route.fulfill({
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
        },
        json: {
          success: true,
          count: 1,
          enquiries: [{ ...lead, bucket: undefined }],
        },
      });
    }
    if (route.request().method() === "PATCH") {
      const body = route.request().postDataJSON();
      lead.follow_up_at = body.at;
      lead.follow_up_date = body.at.slice(0, 10);
      lead.follow_up_status = "Scheduled";
    }
    return route.fulfill({
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "*",
      },
      json: {
        success: true,
        admin: true,
        stats,
        staff: [],
        owners: [],
        services: [],
        count: 1,
        enquiries: [lead],
        enquiry: lead,
        events: [
          {
            activity: "Lead assigned",
            previous: { assigned_to: null },
            current_value: { assigned_to: "member" },
            actor: "admin",
            happened_at: lead.created_at,
          },
        ],
        notes: [],
        history: [],
        analytics: url.searchParams.has("analytics") && {
          stats,
          charts: {
            monthly: series,
            service: series,
            status: series,
            source: [],
            owner: series,
            daily: series,
          },
        },
      },
    });
  });
  await page.goto(vite.resolvedUrls.local[0] + "admin");
  const fits = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await page.getByText("Synthetic lead", { exact: true }).first().waitFor();
    await fits();
    await page.getByLabel("View details for Synthetic lead").click();
    await page.getByText("Lead assigned", { exact: true }).waitFor();
    await page.getByText("Enquiry created", { exact: true }).waitFor();
    await fits();
    if (width === 375) {
      await page.locator("[name=at]").fill("2027-01-01T12:00");
      await page.locator("[name=purpose]").fill("Call");
      await page.getByRole("button", { name: "Schedule", exact: true }).click();
      await page.getByText("Follow-up updated.").last().waitFor();
    }
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Analytics", exact: true }).click();
    await page.getByText("Conversion rate").waitFor();
    await fits();
    await page.getByRole("button", { name: "All leads", exact: true }).click();
  }
  legacy = true;
  await page.reload();
  await page.getByRole("heading", { name: "Dashboard Overview" }).waitFor();
  await page.getByLabel("View details for Synthetic lead").click();
  await page.getByRole("dialog").waitFor();
  assert.deepEqual(errors, []);
});
