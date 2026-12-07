import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { getUserInitials } from "../lib/normalize";

export default function Topbar({ user }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate("/search");
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const displayName = user?.display_name || user?.username || "Creator";

  return (
    <header className="topbar">
      <div className="topbar-welcome">
        <span className="topbar-greeting">Studio Workspace</span>
        <span className="topbar-user-name">Welcome, {displayName}</span>
      </div>

      <form className="topbar-search" onSubmit={handleSubmit} role="search">
        <Search size={17} className="topbar-search-icon" />
        <input
          type="search"
          className="topbar-search-input"
          placeholder="Search visual ideas, ceramics, interiors, palettes..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search Pins"
        />
        <button type="submit" className="topbar-search-submit">
          Search
        </button>
      </form>

      <div className="topbar-actions">
        <Link to="/profile" className="avatar-chip" title="View profile">
          <span className="avatar-circle">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={displayName} />
            ) : (
              getUserInitials(user)
            )}
          </span>
          <span className="avatar-chip-name">{displayName}</span>
        </Link>
      </div>
    </header>
  );
}
