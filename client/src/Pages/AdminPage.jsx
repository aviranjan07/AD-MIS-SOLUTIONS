import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../services/supabase";
import { request } from "../services/access";
import AccountForms from "./AdminLogin";
import Portal from "./Portal";
import "../App.css";
import "../index.css";
import "./access.css";

const path = location.pathname.replace(/\/+$/, "");
const publicPaths = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/access-denied",
];
export default function AdminPage() {
  const [state, setState] = useState({ loading: true });
  const signingOut = useRef(false);
  const denied = useCallback(() => location.replace("/access-denied"), []);
  const sequence = useRef(0);
  const expired = useCallback(() => {
    sequence.current++;
    location.replace("/login?expired=1");
  }, []);
  const accept = useCallback(async (session) => {
    const id = ++sequence.current;
    let account;
    try {
      if (session?.access_token)
        account = await request("/me", null, session.access_token);
      else if (
        ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
      ) {
        try {
          account = await request("/me");
        } catch (e) {
          if (e.status !== 401 && e.status !== 404 && e.status !== 200) throw e;
        }
      }
      if (id !== sequence.current) return;
      if (account && !account.profile?.routes)
        throw Error("Unable to verify portal permissions.");
      if (account && path === "/login") {
        location.replace(account.profile.home);
        return;
      }
      if (!publicPaths.includes(path)) {
        if (!account) {
          location.replace("/login");
          return;
        }
        if (!account.profile.routes.some(([route]) => route === path)) {
          location.replace("/access-denied");
          return;
        }
      }
      setState({ session, account });
    } catch (err) {
      if (id !== sequence.current) return;
      if (err.status === 401 && session) {
        setState({ loading: true });
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
        if (id === sequence.current)
          setState({ reason: "Session expired. Sign in again." });
        return;
      }
      if (err.status === 403) {
        if (
          path !== "/access-denied" &&
          path !== "/reset-password" &&
          path !== "/verify-email"
        ) {
          location.replace("/access-denied");
          return;
        }
        setState({ session, reason: err.message });
      } else setState({ session, error: err.message });
    }
  }, []);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) setState({ error: "Session check timed out." });
    }, 15000);
    const receive = (event, session) => {
      clearTimeout(timer);
      if (!active || signingOut.current) return;
      if (event === "SIGNED_OUT" && !publicPaths.includes(path)) {
        expired();
        return;
      }
      if (event === "PASSWORD_RECOVERY" && path !== "/reset-password") {
        location.replace("/reset-password");
        return;
      }
      if (event === "SIGNED_IN")
        setState((previous) =>
          previous.session?.user?.id === session?.user?.id
            ? previous
            : { loading: true },
        );
      void accept(session);
    };
    const subscription =
      supabase?.auth.onAuthStateChange(receive).data.subscription;
    if (!subscription) queueMicrotask(() => receive("INITIAL_SESSION", null));
    const restore = (e) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    window.addEventListener("ad-expired", expired);
    return () => {
      active = false;
      clearTimeout(timer);
      subscription?.unsubscribe();
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("ad-expired", expired);
    };
  }, [accept, expired]);
  const { session, account, error, loading } = state;
  useEffect(() => {
    if (!account || publicPaths.includes(path)) return;
    const timer = account.demo
      ? setTimeout(expired, Math.max(1, account.expires - Date.now()))
      : null;
    const refresh = () => {
      if (!document.hidden) void accept(session);
    };
    const poll = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [account, session, accept, expired]);
  async function logout() {
    signingOut.current = true;
    sequence.current++;
    setState({ loading: true });
    try {
      if (account?.demo) await request("/logout", {});
      if (session) {
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) throw error;
      }
      location.replace("/login");
    } catch {
      signingOut.current = false;
      setState({
        session,
        account,
        error: "Sign out failed. Check your connection and retry.",
      });
    }
  }
  if (loading || error)
    return (
      <main className="auth-message">
        {loading ? (
          <p role="status">Checking session…</p>
        ) : (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => location.reload()}>Retry</button>
            {(session || account) && <button onClick={logout}>Sign out</button>}
          </>
        )}
      </main>
    );
  if (!publicPaths.includes(path) && account)
    return (
      <Portal
        key={account.profile.id}
        {...{ path, session, account, logout }}
        onDenied={denied}
        refresh={() => accept(session)}
      />
    );
  const reason =
    state.reason ||
    (location.search.includes("expired=1")
      ? "Session expired. Sign in again."
      : "");
  return (
    <AccountForms
      {...{
        path: publicPaths.includes(path) ? path : "/login",
        session,
        account,
        reason,
        logout,
        accept,
      }}
    />
  );
}
