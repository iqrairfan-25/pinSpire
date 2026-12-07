import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { extractUser } from "../lib/normalize";

export default function Register({ onAuthenticated, notify }) {
  const [form, setForm] = useState({
    username: "",
    display_name: "",
    email: "",
    password: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    setSubmitting(true);

    try {
      await api.register({
        username: form.username.trim(),
        display_name: form.display_name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      const meRes = await api.me();
      const user = extractUser(meRes);
      onAuthenticated?.(user);
      notify?.("Your studio account is ready.", "success");
      navigate("/");
    } catch (err) {
      setError(err.message || "Registration failed. Please check your details.");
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
          <h1>Build boards that evolve with your taste.</h1>
          <p>
            Join a creative discovery platform where every pin you like, save,
            and explore sharpens your personalized recommendation feed.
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
          <h2>Create Account</h2>
          <p className="auth-card-sub">
            Start collecting pins and organizing visual moodboards.
          </p>

          {error && <div className="alert-banner alert-error">{error}</div>}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="reg-username" className="form-label">
                Username
              </label>
              <input
                id="reg-username"
                type="text"
                className="form-input"
                placeholder="atelier_hana"
                value={form.username}
                onChange={updateField("username")}
                required
                maxLength={50}
                autoComplete="username"
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-display" className="form-label">
                Display Name
              </label>
              <input
                id="reg-display"
                type="text"
                className="form-input"
                placeholder="Hana Malik"
                value={form.display_name}
                onChange={updateField("display_name")}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-email" className="form-label">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                className="form-input"
                placeholder="hana@example.com"
                value={form.email}
                onChange={updateField("email")}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-password" className="form-label">
                Password (min. 8 characters)
              </label>
              <input
                id="reg-password"
                type="password"
                className="form-input"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={updateField("password")}
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ marginTop: "6px", width: "100%" }}
            >
              <span>{submitting ? "Creating account..." : "Create Account"}</span>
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
            Already have an account?{" "}
            <Link
              to="/login"
              style={{
                color: "var(--accent-terracotta-hover)",
                fontWeight: 600,
              }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
