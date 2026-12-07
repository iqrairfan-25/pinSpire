import React from "react";
import { Link } from "react-router-dom";
import { Mail, AtSign, FolderKanban, BarChart3 } from "lucide-react";
import { getUserInitials } from "../lib/normalize";

export default function Profile({ user }) {
  const displayName = user?.display_name || user?.username || "Studio Member";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">
            Your authenticated PINSPIRE studio identity.
          </p>
        </div>
      </div>

      <section className="panel-card" style={{ maxWidth: "640px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            flexWrap: "wrap",
            marginBottom: "24px",
          }}
        >
          <div
            className="avatar-circle"
            style={{ width: "74px", height: "74px", fontSize: "24px" }}
          >
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={displayName} />
            ) : (
              getUserInitials(user)
            )}
          </div>

          <div>
            <h2 style={{ fontSize: "30px" }}>{displayName}</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
              Active PHP Session
            </p>
          </div>
        </div>

        <div className="form-stack" style={{ gap: "12px", marginBottom: "24px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 14px",
              borderRadius: "12px",
              background: "var(--bg-surface-muted)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <AtSign size={16} style={{ color: "var(--accent-terracotta)" }} />
            <span style={{ fontSize: "14px" }}>
              <strong>Username:</strong> {user?.username || "—"}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 14px",
              borderRadius: "12px",
              background: "var(--bg-surface-muted)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <Mail size={16} style={{ color: "var(--accent-terracotta)" }} />
            <span style={{ fontSize: "14px" }}>
              <strong>Email:</strong> {user?.email || "—"}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <Link to="/boards" className="btn btn-primary">
            <FolderKanban size={16} />
            <span>View My Boards</span>
          </Link>
          <Link to="/dashboard" className="btn btn-secondary">
            <BarChart3 size={16} />
            <span>Studio Analytics</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
