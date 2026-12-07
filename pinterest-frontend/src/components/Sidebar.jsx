import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Home,
  Compass,
  Search,
  FolderKanban,
  PlusSquare,
  BarChart3,
  User,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/search", label: "Search", icon: Search },
  { to: "/boards", label: "My Boards", icon: FolderKanban },
  { to: "/create", label: "Create Pin", icon: PlusSquare },
  { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/profile", label: "Profile", icon: User },
];

const MOBILE_PRIMARY = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/search", label: "Search", icon: Search },
  { to: "/boards", label: "Boards", icon: FolderKanban },
  { to: "/create", label: "Create", icon: PlusSquare },
];

export default function Sidebar({ collapsed, onToggleCollapse, onLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
        <div className="sidebar-header">
          <NavLink to="/" className="brand-mark" aria-label="PINSPIRE Home">
            <span className="brand-badge">P</span>
            <span className="brand-name">PINSPIRE</span>
          </NavLink>
          <button
            type="button"
            className="collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}

          <button
            type="button"
            className="nav-item nav-item-logout"
            onClick={onLogout}
            title={collapsed ? "Logout" : undefined}
          >
            <LogOut size={18} />
            <span className="nav-label">Logout</span>
          </button>
        </nav>

        
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {MOBILE_PRIMARY.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `mobile-nav-item ${isActive ? "active" : ""}`}
          >
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className="mobile-nav-item"
          style={{ border: "none", background: "transparent" }}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="More navigation options"
        >
          {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Overflow Drawer */}
      {mobileMenuOpen && (
        <div className="modal-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Studio Menu</h3>
              <button
                type="button"
                className="collapse-btn"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            </div>
            <div className="form-stack">
              <NavLink
                to="/dashboard"
                className="nav-item"
                onClick={() => setMobileMenuOpen(false)}
              >
                <BarChart3 size={18} />
                <span>Dashboard</span>
              </NavLink>
              <NavLink
                to="/profile"
                className="nav-item"
                onClick={() => setMobileMenuOpen(false)}
              >
                <User size={18} />
                <span>Profile</span>
              </NavLink>
              <button
                type="button"
                className="nav-item nav-item-logout"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
