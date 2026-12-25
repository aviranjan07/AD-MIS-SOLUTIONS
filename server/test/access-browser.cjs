const { chromium } = require("playwright-core");
const test = require("node:test");
const assert = require("node:assert/strict");
test("central login, protected direct links and six dashboards at three widths", async (t) => {
  const { preview } =
    await import("../../client/node_modules/vite/dist/node/index.js");
  const vite = await preview({
    root: "client",
    preview: { host: "127.0.0.1", port: 4187 },
  });
  t.after(() => vite.close());
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const base = vite.resolvedUrls.local[0];
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("dialog", (d) => d.accept());
  await page.route("**/*", (route) =>
    route.request().url().startsWith(base) ? route.continue() : route.abort(),
  );
  const go = (p) => page.goto(base + p);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const link = (name) => page.getByRole("link", { name, exact: true });
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor();
  const path = (p) => page.waitForURL(base + p);
  const fits = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page.url(),
    );
  async function login(user, home) {
    await btn("Try isolated demo accounts").click();
    await page
      .getByLabel("Sample account")
      .selectOption(user + "@example.test");
    await btn("Enter demo").click();
    if (home) {
      await path(home);
      await btn("Sign out").first().waitFor();
    }
  }
  try {
    await go("admin/users");
    await path("login");
    await page.evaluate(() => localStorage.setItem("role", "super_admin"));
    await btn("Show password").click();
    await btn("Hide password").click();
    await btn("Try isolated demo accounts").click();
    await page.getByLabel("Temporary code").fill("wrong");
    await btn("Enter demo").click();
    await see("Invalid or expired sample code.");
    await page
      .getByLabel("Sample account")
      .selectOption("inactive@example.test");
    await btn("Enter demo").click();
    await see("This sample account is inactive.");
    await go("login");
    for (const [user, home] of [
      ["sia", "super-admin"],
      ["arjun", "admin"],
      ["meera", "manager"],
      ["asha", "employee"],
      ["cedar", "client"],
      ["sam", "student"],
    ]) {
      await login(user, home);
      if (["admin", "manager", "employee"].includes(home))
        await page.getByText("Mira Das", { exact: true }).first().waitFor();
      if (home === "client") await see("Dashboard review");
      if (home === "student") await see("Clean a sales sheet");
      if (home === "super-admin") await btn("Invite user").waitFor();
      for (const width of [375, 768, 1440]) {
        await page.setViewportSize({ width, height: 850 });
        await fits();
      }
      if (home === "admin") {
        await link("User directory").click();
        await btn("Invite user").click();
        await page.getByLabel("Full name").fill("Local Learner");
        await page.getByLabel("Email address").fill("learner@example.test");
        assert.equal(
          await page
            .locator("select[name=role] option[value=super_admin]")
            .count(),
          0,
        );
        await page.getByLabel("Account role").selectOption("student");
        await btn("Submit invitation").click();
        await see("Invitation pending · no email sent.");
        await btn("Deactivate account").click();
        await btn("Activate account").click();
        await btn("Request password reset").click();
        await see("Reset invitation recorded · no email sent.");
      }
      if (home === "manager") {
        await link("Team").click();
        await see("Asha Rao");
        assert.equal(
          await page.getByText("Dev Shah", { exact: true }).count(),
          0,
        );
      }
      if (home === "employee") {
        await page.goto(base + "admin/users?role=super_admin");
        await path("access-denied");
        await link("Go to my dashboard").click();
        await path("employee");
      }
      if (home === "student") {
        await btn("View course").count();
        await link("View course").first().click();
        await btn("Start free course").click();
        await page.getByRole("heading", { name: "Normalize names" }).waitFor();
        await page.locator("[name=answer]").fill("North Zone");
        const saved = page.waitForResponse(
          (r) =>
            r.url().endsWith("/learning") &&
            r.request().postDataJSON().record.done === 1,
        );
        await btn("Check answer").click();
        assert.equal((await saved).status(), 200);
        await page.reload();
        await btn("Next lesson").waitFor();
      }
      await link("Profile & security").click();
      await btn("Sign out").click();
      await path("login");
      await btn("Sign in").waitFor();
    }
    await go("forgot-password");
    await btn("Send recovery link").waitFor();
    await go("reset-password");
    await link("Request a new link").waitFor();
    await go("verify-email");
    await see("Check your inbox");
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log(
      page.url(),
      (await page.locator("body").innerText()).slice(0, 800),
    );
    throw e;
  }
});
