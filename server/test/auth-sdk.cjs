const { chromium } = require("playwright-core");
const test = require("node:test");
const assert = require("node:assert/strict");
test("Supabase SDK with intercepted endpoints, login persistence, recovery and logout", async (t) => {
  const { createServer } =
    await import("../../client/node_modules/vite/dist/node/index.js");
  const vite = await createServer({
    root: "client",
    configFile: false,
    envDir: false,
    server: { host: "127.0.0.1", port: 0 },
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(
        "https://tenant.example.test",
      ),
      "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify("sample"),
      "import.meta.env.VITE_API_URL": JSON.stringify(
        "https://tenant.example.test",
      ),
    },
  });
  t.after(() => vite.close());
  await vite.listen();
  const browser = await chromium.launch({ channel: "msedge" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const base = vite.resolvedUrls.local[0];
  const user = { id: "sample", email: "person@example.test" };
  const part = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const jwt = [
    part({ alg: "HS256" }),
    part({ sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600 }),
    part("sample"),
  ].join(".");
  let recovery = false,
    changed = false;
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (req.url().startsWith(base)) return route.continue();
    if (url.host !== "tenant.example.test") return route.abort();
    const reply = (json, status = 200) =>
      route.fulfill({
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
          "access-control-allow-methods": "*",
        },
        json,
        status,
      });
    if (req.method() === "OPTIONS") return reply({});
    if (url.pathname === "/auth/v1/token")
      return req.postDataJSON().password === "invalid"
        ? reply({ message: "invalid" }, 400)
        : reply({
            access_token: jwt,
            refresh_token: "sample",
            expires_in: 3600,
            token_type: "bearer",
            user,
          });
    if (url.pathname === "/api/access/me")
      return reply({
        profile: {
          ...user,
          name: "Person",
          label: "Student",
          home: "/student",
          permissions: [],
          routes: [["/student", "Student dashboard"]],
        },
      });
    if (url.pathname === "/auth/v1/recover")
      recovery =
        url.searchParams.get("redirect_to") === base + "reset-password";
    if (url.pathname === "/auth/v1/user" && req.method() === "PUT")
      changed = true;
    return reply(user);
  });
  await page.goto(base + "forgot-password");
  await page.fill("[name=email]", user.email);
  await page.click("button.auth-submit");
  await page.getByText("Check your inbox").waitFor();
  assert.ok(recovery);
  for (const remember of [false, true]) {
    await page.goto(base + "login");
    await page.fill("[name=email]", user.email);
    await page.fill("[name=password]", "invalid");
    await page.click("button.auth-submit");
    await page.getByText(/Sign-in failed/).waitFor();
    await page.fill("[name=password]", "synthetic sample");
    if (remember) await page.check("[name=remember]");
    await page.click("button.auth-submit");
    await page.waitForURL(base + "student");
    await page.getByText("Welcome, Person").waitFor();
    assert.equal(
      await page.evaluate(() => !!localStorage.getItem("sb-tenant-auth-token")),
      remember,
    );
    await page.goto(base + "reset-password");
    await page.fill("[name=password]", "another synthetic sample");
    await page.fill("[name=repeat]", "another synthetic sample");
    await page.getByText("Save password").click();
    await page.getByText("Continue", { exact: true }).click();
    await page.waitForURL(base + "login");
    assert.ok(changed);
    assert.equal(
      await page.evaluate(
        () =>
          localStorage.getItem("sb-tenant-auth-token") ||
          sessionStorage.getItem("sb-tenant-auth-token"),
      ),
      null,
    );
  }
});
