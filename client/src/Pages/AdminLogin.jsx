import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, ArrowUpRight } from "lucide-react";
import { request, signIn, recover, passwordChange } from "../services/access";

function Password({ label = "Password", name = "password", fresh = false }) {
  const [show, toggle] = useState(false);
  return (
    <label>
      {label}
      <span className="password-control">
        <input
          name={name}
          required
          type={show ? "text" : "password"}
          minLength={fresh ? 12 : 1}
          maxLength={256}
          autoComplete={fresh ? "new-password" : "current-password"}
        />
        <button
          type="button"
          aria-label={(show ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={show}
          onClick={() => toggle(!show)}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  );
}
export function PasswordForm({ finish }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  return success ? (
    <div>
      <p role="status">Password updated successfully.</p>
      <button onClick={finish}>Continue</button>
    </div>
  ) : (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const { password, repeat } = Object.fromEntries(new FormData(form));
        if (password !== repeat) return setError("Passwords do not match.");
        setBusy(true);
        setError("");
        try {
          await passwordChange(password);
          form.reset();
          setSuccess(true);
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>Use at least 12 characters and a unique password.</p>
      <Password fresh label="New password" />
      <Password fresh name="repeat" label="Confirm password" />
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Updating…" : "Save password"}</button>
    </form>
  );
}
const titles = {
  "/login": "Welcome back",
  "/forgot-password": "Recover access",
  "/reset-password": "Set your password",
  "/verify-email": "Check your inbox",
  "/access-denied": "Access denied",
};
export default function AccountForms({
  path,
  session,
  account,
  reason,
  logout,
  accept,
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [fixture, setFixture] = useState(null);
  const [sent, setSent] = useState(false);
  const login = path === "/login",
    forgot = path === "/forgot-password";
  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err.message || "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function examples() {
    const data = await request("/examples");
    setFixture(data);
  }
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    run(async () => {
      if (forgot) {
        await recover(email);
        setSent(true);
        return;
      }
      if (fixture) {
        try {
          const data = await request("/login", {
            email,
            code: form.get("code"),
          });
          location.replace(data.profile.home);
        } catch (err) {
          await examples();
          throw err;
        }
      } else
        await accept(
          await signIn(email, form.get("password"), form.has("remember")),
        );
    });
  }
  return (
    <main className="auth-page">
      <aside>
        <a href="/" className="access-logo">
          AD<span>Solutions</span>
        </a>
        <div>
          <small>One account · Six workspaces</small>
          <h1>
            Start where you <em>left off.</em>
          </h1>
          <p>
            Follow an enquiry, review a milestone or continue a lesson. Your
            account opens the right workspace.
          </p>
        </div>
        <a href="/">
          Back to the website <ArrowUpRight size={16} />
        </a>
      </aside>
      <section className="auth-form">
        <div>
          <LockKeyhole size={24} />
          <h2>{sent ? titles["/verify-email"] : titles[path]}</h2>
          {reason && <p role="alert">{reason}</p>}
          {error && <p role="alert">{error}</p>}
          {sent || path === "/verify-email" ? (
            <>
              <p>
                {sent
                  ? "If the address is eligible, a recovery link will arrive shortly."
                  : "Follow the link in your invitation or verification email. Check spam and ask the inviting administrator to resend an expired link."}
              </p>
              {account && (
                <a href={account.profile.home}>Continue to dashboard</a>
              )}
            </>
          ) : login || forgot ? (
            <>
              <p>
                {login
                  ? "Use the email assigned by your administrator."
                  : "Enter the email associated with your account."}
              </p>
              <form key={fixture?.code || "live"} onSubmit={submit}>
                {fixture ? (
                  <div className="sample-access">
                    <strong>Local demo · fictional accounts only</strong>
                    <p>
                      No real sign-in or email. Choose a sample and enter the
                      temporary code <b>{fixture.code}</b>.
                    </p>
                    <label>
                      Sample account
                      <select name="email">
                        {fixture.examples.map((u) => (
                          <option key={u.email} value={u.email}>
                            {u.label} · {u.name}
                            {!u.active ? " (disabled)" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Temporary code
                      <input
                        required
                        name="code"
                        autoComplete="off"
                        defaultValue={fixture.code}
                      />
                    </label>
                  </div>
                ) : (
                  <>
                    <label>
                      Email address
                      <input
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                        placeholder="you@example.com"
                      />
                    </label>
                    {login && (
                      <>
                        <Password />
                        <div className="auth-row">
                          <label>
                            <input type="checkbox" name="remember" /> Remember
                            me
                          </label>
                          <a href="/forgot-password">Forgot password?</a>
                        </div>
                      </>
                    )}
                  </>
                )}
                <button className="auth-submit" disabled={busy}>
                  {busy
                    ? "Please wait…"
                    : forgot
                      ? "Send recovery link"
                      : fixture
                        ? "Enter demo"
                        : "Sign in"}
                </button>
              </form>
              {login && (
                <>
                  <a href="/verify-email">Have an invitation?</a>
                  {["localhost", "127.0.0.1", "[::1]"].includes(
                    location.hostname,
                  ) && (
                    <button
                      disabled={busy}
                      className="auth-secondary"
                      onClick={() => {
                        if (fixture) {
                          setFixture(null);
                          setError("");
                        } else run(examples);
                      }}
                    >
                      {fixture
                        ? "Use Supabase login"
                        : "Try isolated demo accounts"}
                    </button>
                  )}
                  <a href="/workspace">Explore the public sample workspace</a>
                </>
              )}
            </>
          ) : path === "/reset-password" ? (
            session && !account?.demo ? (
              <PasswordForm finish={logout} />
            ) : (
              <>
                <p>
                  A valid recovery session is required. This link may have
                  expired.
                </p>
                <a href="/forgot-password">Request a new link</a>
              </>
            )
          ) : (
            <>
              <p>
                Your account does not have access to this page. Contact an
                administrator if your profile needs updating.
              </p>
              {account && <a href={account.profile.home}>Go to my dashboard</a>}
            </>
          )}
          {!login &&
            (account || session ? (
              <button className="auth-secondary" onClick={logout}>
                Sign out
              </button>
            ) : (
              <a href="/login">Return to sign in</a>
            ))}
        </div>
      </section>
    </main>
  );
}
