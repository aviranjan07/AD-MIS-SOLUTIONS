// Run from project root after the client build. Intercept all external calls.
const test = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
test("production preview · workspace, client, courses, public enquiry and chat", async (t) => {
  const { preview } =
    await import("../../client/node_modules/vite/dist/node/index.js");
  const vite = await preview({
    root: "client",
    preview: { host: "127.0.0.1", port: 4182 },
  });
  t.after(() => vite.close());
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("dialog", (d) => d.accept());
  const base = vite.resolvedUrls.local[0];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/enquiries" || url.pathname === "/api/chat")
      return route.fulfill({
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
          "access-control-allow-methods": "*",
        },
        json: { success: true, reply: "Synthetic chat response" },
      });
    if (url.href.startsWith(base)) return route.continue();
    return route.abort();
  });
  const go = (path) => page.goto(base + path);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const link = (name) => page.getByRole("link", { name, exact: true });
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const fill = (label, value) =>
    page.getByLabel(label, { exact: true }).first().fill(value);
  const fits = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page.url(),
    );
  try {
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await go("workspace");
      await see("Mira Das");
      await fits();
      if (width === 375) {
        const csv = page.waitForEvent("download");
        await btn("Export CSV").click();
        assert.equal((await csv).suggestedFilename(), "leads.csv");
      }
      await btn("Calendar").click();
      await btn("Open lead").first().waitFor();
      await fits();
      if (width === 375) {
        const ics = page.waitForEvent("download");
        await btn("Download ICS").first().click();
        assert.equal((await ics).suggestedFilename(), "appointment.ics");
      }
      await btn("Open lead").first().click();
      await page.getByRole("dialog").waitFor();
      await fits();
      await page.keyboard.press("Escape");
      await link("Employees").click();
      await see("Asha Rao");
      await fits();
      await btn("View as employee").first().click();
      await see("Mira Das");
      assert.equal(await page.locator(".admin-status:enabled").count(), 0);
      await btn("Return to employees").click();
      await link("Website analytics").click();
      await btn("Explore sample data").click();
      await see("Session conversion");
      await fits();
      await go("workspace/client");
      await see("Dashboard review");
      await fits();
      await btn("Documents & billing").click();
      await btn("Download invoice").first().waitFor();
      await fits();
      await go("academy");
      await see("Clean a sales sheet");
      await fits();
    }
    await go("workspace#create");
    await fill("Full name", "New Sample");
    await fill("Email", "sample@example.test");
    await fill("Service", "Reporting");
    await fill("Project details", "Synthetic test");
    await btn("Create lead").click();
    await see("New Sample");
    await page.getByLabel("View details for New Sample").click();
    await page.getByLabel("Lead owner").selectOption({ index: 1 });
    await btn("Save owner").click();
    await see("Lead assigned");
    await page.locator("[name=at]").fill("2028-04-10T09:00");
    await page.locator("[name=purpose]").fill("Review");
    await btn("Schedule").click();
    await see("Follow-up scheduled");
    await btn("complete").click();
    await see("Follow-up completed");
    await page.keyboard.press("Escape");
    await btn("Analytics").click();
    await see("Lead analytics");
    await link("Employees").click();
    await fill("Employee name", "New Staff");
    await fill("Work email", "team@example.test");
    await fill("Department", "Delivery");
    await btn("Add employee").click();
    await page.getByRole("heading", { name: "New Staff" }).waitFor();
    await btn("Deactivate").last().click();
    await btn("Reactivate").click();
    await page
      .getByRole("article")
      .filter({ hasText: "New Staff" })
      .last()
      .getByRole("button", { name: "Deactivate" })
      .waitFor();
    await go("workspace/client");
    await btn("Approve milestone").click();
    await see(
      "2 of 3 approved · Target " +
        (await page.evaluate(() =>
          new Date(Date.now() + 10 * 86400000 + 19800000)
            .toISOString()
            .slice(0, 10),
        )),
    );
    await btn("Support · 0").click();
    await fill("Subject", "Report check");
    await fill("Message", "When is the next review?");
    await btn("Open request").click();
    await see("Report check");
    await link("Admin preview").click();
    await btn("Support · 1").click();
    await fill("Reply", "Friday");
    await btn("Send reply").click();
    await see("Friday");
    await link("Client preview").click();
    await btn("Support · 1").click();
    await see("Friday");
    await btn("Resolve").click();
    await btn("Reopen").waitFor();
    await go("workspace");
    await btn("Converted leads").click();
    await page.locator(".admin-view-button").first().click();
    await page.getByRole("link", { name: /Create client project/ }).click();
    await fill("Project name", "Handoff example");
    await fill("Target date", "2028-02-20");
    await btn("Create project").click();
    await page.getByRole("heading", { name: "Handoff example" }).waitFor();
    await fill("New milestone", "First review");
    await btn("Add milestone").click();
    await see("First review");
    await btn("Submit for review").click();
    await see("For review");
    await page.getByRole("link", { name: /Preview as/ }).click();
    await btn("Approve milestone").waitFor();
    assert.equal(await page.locator("select option").count(), 1);
    await go("academy#sheets");
    await btn("Start free course").click();
    for (const answer of ["North Zone", "1075", "1500"]) {
      await page
        .getByRole("heading", {
          name: {
            "North Zone": "Normalize names",
            1075: "Calculate net sales",
            1500: "Reconcile a region",
          }[answer],
        })
        .waitFor();
      await page.locator("[name=answer]").fill(answer);
      await btn("Check answer").click();
      if (answer !== "1500") await btn("Next lesson").click();
    }
    await see("Course completed");
    await page.reload();
    await see("Course completed");
    const download = page.waitForEvent("download");
    await btn("Download completion & notes").click();
    assert.equal((await download).suggestedFilename(), "sheets-completion.txt");
    await go("");
    await btn("Enable local analytics").click();
    await btn("Open AI chat").click();
    await fill("Your message", "What do you do?");
    await btn("Send message").click();
    await see("Synthetic chat response");
    await btn("Close chatbot").click();
    await page.locator("#contact [name=full_name]").fill("Sample");
    await page.locator("#contact [name=email]").fill("sample@example.test");
    await page.locator("#contact [name=service]").selectOption({ index: 1 });
    await page.locator("#contact [name=project_details]").fill("Reports");
    await btn("Submit Enquiry").click();
    await btn("Enquiry sent").waitFor();
    await go("workspace#website");
    await see("Enquiring sessions");
    await see("Enquiry");
    for (const path of [
      "services",
      "pricing",
      "portfolio",
      "demos",
      "project-estimator",
    ]) {
      await go(path);
      await page.locator("main h1").first().waitFor();
      assert.equal(await page.getByText("404 / Page not found").count(), 0);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    console.log(
      page.url(),
      (await page.locator("body").innerText()).slice(0, 550),
    );
    throw error;
  }
});
