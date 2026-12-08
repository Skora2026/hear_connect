import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiError } from "../api";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import "./admin.css";
import BrandMark from "../components/BrandMark.jsx";
import usePageMeta from "../usePageMeta.js";

export default function AdminLogin() {
  usePageMeta("Clinic admin sign in", "Hear Connect clinic administration.", null, { noindex: true });
  const { login, token } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (token) navigate("/admin", { replace: true });
  }, [token, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate("/admin", { replace: true });
    } catch (requestError) {
      setError(apiError(requestError, "Could not sign in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login__card" onSubmit={handleSubmit}>
        <div className="admin-brand">
          <BrandMark className="admin-brand__logo" />
          <div>
            <strong>Hear Connect</strong>
            <span>Clinic admin</span>
          </div>
        </div>

        <h1>Sign in</h1>
        <p className="admin-muted">Manage products, orders and clinic settings.</p>

        {error && <div className="admin-alert admin-alert--error">{error}</div>}

        <label className="admin-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="admin-field">
          <span>Password</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        <button className="admin-button" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>

        <Link className="admin-back-link" to="/">
          ← Back to website
        </Link>
      </form>
    </div>
  );
}
