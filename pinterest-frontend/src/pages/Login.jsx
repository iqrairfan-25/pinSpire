import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { extractUser } from "../lib/normalize";

export default function Login({ onAuthenticated, notify }) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await api.login({ login: login.trim(), password });
      const meRes = await api.me();
      const user = extractUser(meRes);
      onAuthenticated?.(user);
      notify?.("Welcome back to PINSPIRE.", "success");
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid credentials. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-editorial-panel">
        <div className="auth-brand-row">
          <span className="brand-badge">P</span>
          <span className="auth-brand-title">PINSPIRE</span>
        </div>

        <div className="auth-quote">
          <h1>Curate your visual studio, guided by what moves you.</h1>
          <p>
            Collect architectural details, tactile palettes, ceramics, and
            everyday inspiration—powered by personalized discovery from your
            own interactions.
          </p>
        </div>

        <div className="auth-swatch-row" aria-hidden="true">
          <span className="auth-swatch" style={{ background: "#F7F4EF" }} />
          <span className="auth-swatch" style={{ background: "#C87565" }} />
          <span className="auth-swatch" style={{ background: "#B28A91" }} />
          <span className="auth-swatch" style={{ background: "#A1AA91" }} />
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <h2>Sign In</h2>
          <p className="auth-card-sub">
            Enter your username or email to return to your boards.
          </p>

          {error && <div className="alert-banner alert-error">{error}</div>}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="login-input" className="form-label">
                Username or Email
              </label>
              <input
                id="login-input"
                type="text"
                className="form-input"
                placeholder="studio@example.com"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="form-field">
              <label htmlFor="password-input" className="form-label">
                Password
              </label>
              <input
                id="password-input"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ marginTop: "6px", width: "100%" }}
            >
              <span>{submitting ? "Signing in..." : "Sign In"}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <p
            style={{
              marginTop: "20px",
              fontSize: "13px",
              color: "var(--text-muted)",
              textAlign: "center",
            }}
          >
            New to PINSPIRE?{" "}
            <Link
              to="/register"
              style={{
                color: "var(--accent-terracotta-hover)",
                fontWeight: 600,
              }}
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
