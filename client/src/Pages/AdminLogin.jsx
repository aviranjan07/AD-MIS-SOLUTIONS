
import { useState } from "react";
import { supabase } from "../services/supabase";

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      onLogin(data.session);
    } catch {
      setError("Unable to sign in. Check your credentials and connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-container">
      <form className="admin-login-form" onSubmit={handleLogin}>
        <h1>AD MIS Solutions</h1>
        <h2>Admin Portal</h2>
        <p>Sign in to manage customer enquiries.</p>

        <label htmlFor="admin-email">Email Address</label>
        <input
          id="admin-email" autoComplete="username" type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter admin email"
          required
        />

        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password" autoComplete="current-password" type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          required
        />

        {error && <p role="alert" className="admin-login-error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>
        <a href="/workspace" className="sample-login">Explore the sample workspace</a>
      </form>
    </div>
  );
}

export default AdminLogin;
