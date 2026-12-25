import { useEffect, useState } from "react";
import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";
import { supabase } from "../services/supabase";
import "../App.css";
import "../index.css";

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Supabase emits INITIAL_SESSION, then refresh and cross-tab changes.
    const timer = setTimeout(() => {
      setFailure("Session check timed out.");
      setAuthChecking(false);
    }, 15000);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      clearTimeout(timer);
      setSession(next);
      setAuthChecking(false);
      if (event === "SIGNED_OUT") setFailure("");
    });
    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  async function logout() {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setSession(null);
      setFailure("");
    } catch {
      setFailure("Sign out failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (authChecking || busy || failure) {
    return (
      <div className="admin-login-container">
        <div className="admin-login-form">
          {busy || authChecking ? <p role="status">{busy ? "Signing out..." : "Checking session..."}</p> : <>
            <p role="alert">{failure}</p>
            <button onClick={() => location.reload()}>Retry</button>
            {session && <button onClick={logout}>Sign out</button>}
          </>}
        </div>
      </div>
    );
  }

  if (!session) return <AdminLogin onLogin={setSession} />;
  return <AdminDashboard key={session.user.id} session={session}
    onLogout={logout} onDenied={setFailure} />;
}
