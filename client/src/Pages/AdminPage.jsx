import { useEffect, useState } from "react";
import AdminLogin from "./AdminLogin";
import AdminDashboard from "./AdminDashboard";
import { supabase } from "../services/supabase";
import "../App.css";
import "../index.css";

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  useEffect(() => {
    // Load optional Admin fonts asynchronously so blocked/offline CDNs never break CSS preload.
    const href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap";
    if (document.querySelector(`link[data-admin-font="true"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute("data-admin-font", "true");
    document.head.appendChild(link);
    return () => link.remove();
  }, []);
  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (mounted) {
        if (error) {
          console.error("Session error:", error);
        }

        setSession(data.session);
        setAuthChecking(false);
      }
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
        setAuthChecking(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);
  if (authChecking) {
    return (
      <div className="admin-login-container">
        Checking session...
      </div>
    );
  }

  if (!session) {
    return <AdminLogin onLogin={setSession} />;
  }

  return (
    <AdminDashboard
      session={session}
      onLogout={async () => {
        const { error } = await supabase.auth.signOut();

        if (error) {
          console.error("Logout error:", error);
        }
      }}
    />
  );
}
