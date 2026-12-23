
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./lib/supabaseClient";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError("Incorrect email or password. Please try again.");
        return;
      }

      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (roleError || roleData?.role !== "owner") {
        await supabase.auth.signOut();
        setError("You are not authorised to access the owner dashboard.");
        return;
      }

      navigate("/owner", { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="owner-login">
      <form className="owner-login-card" onSubmit={handleLogin}>
        <h1>MANA PARAMPARA</h1>
        <h2>Owner Login</h2>
        <p>Sign in to manage your store.</p>

        <label htmlFor="owner-email">Email address</label>
        <input
          id="owner-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter owner email"
          autoComplete="username"
          required
          disabled={loading}
        />

        <label htmlFor="owner-password">Password</label>
        <input
          id="owner-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter password"
          autoComplete="current-password"
          required
          disabled={loading}
        />

        {error && (
          <p className="owner-login-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>

        <Link to="/">Back to customer shop</Link>
      </form>
    </main>
  );
}

