import React, { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "./lib/api";
import { extractUser, getPinId } from "./lib/normalize";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import SavePinModal from "./components/SavePinModal";
import PinDetailModal from "./components/PinDetailModal";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Search from "./pages/Search";
import Boards from "./pages/Boards";
import BoardDetail from "./pages/BoardDetail";
import CreatePin from "./pages/CreatePin";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";

function ProtectedLayout({
  user,
  collapsed,
  onToggleCollapse,
  onLogout,
  children,
}) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className={`app-shell ${collapsed ? "sidebar-is-collapsed" : ""}`}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        onLogout={onLogout}
      />
      <div className="main-wrapper">
        <Topbar user={user} />
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [saveModalPin, setSaveModalPin] = useState(null);
  const [detailModalState, setDetailModalState] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [toasts, setToasts] = useState([]);
  const navigate = useNavigate();

  const notify = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const handleAuthError = useCallback(() => {
    setUser(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const res = await api.me();
        if (!active) return;
        setUser(extractUser(res));
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthChecking(false);
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session state even if session already expired
    } finally {
      setUser(null);
      notify("Signed out.", "info");
      navigate("/login", { replace: true });
    }
  };

  const handleOpenPinDetail = useCallback(
    (pin, onRemoveFromBoard = null) => {
      setDetailModalState({ pin, onRemoveFromBoard });
      const pinId = getPinId(pin);
      if (pinId) {
        api.recordInteraction(pinId, "click").catch((err) => {
          if (err?.isAuthError) handleAuthError();
        });
      }
    },
    [handleAuthError]
  );

  const handleDetailLike = async (pinId) => {
    try {
      await api.recordInteraction(pinId, "like");
    } catch (err) {
      if (err?.isAuthError) handleAuthError();
    }
  };

  const handleDetailShare = async (pin) => {
    const pinId = getPinId(pin);
    try {
      await api.recordInteraction(pinId, "share");
    } catch (err) {
      if (err?.isAuthError) handleAuthError();
    }
    if (navigator.clipboard && pin.media_url) {
      navigator.clipboard.writeText(pin.media_url).catch(() => {});
    }
    notify(`Shared "${pin.title}"`, "success");
  };

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--bg-ivory)",
          color: "var(--text-muted)",
          fontFamily: "var(--font-display)",
          fontSize: "24px",
        }}
      >
        Opening PINSPIRE Studio...
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/" replace />
            ) : (
              <Login onAuthenticated={setUser} notify={notify} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/" replace />
            ) : (
              <Register onAuthenticated={setUser} notify={notify} />
            )
          }
        />

        <Route
          path="/"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <Home
                onOpenSaveModal={setSaveModalPin}
                onOpenPinDetail={handleOpenPinDetail}
                onAuthError={handleAuthError}
                notify={notify}
                refreshTrigger={refreshTrigger}
              />
            </ProtectedLayout>
          }
        />

        <Route
          path="/explore"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <Explore
                onOpenSaveModal={setSaveModalPin}
                onOpenPinDetail={handleOpenPinDetail}
                onAuthError={handleAuthError}
                notify={notify}
                refreshTrigger={refreshTrigger}
              />
            </ProtectedLayout>
          }
        />

        <Route
          path="/search"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <Search
                onOpenSaveModal={setSaveModalPin}
                onOpenPinDetail={handleOpenPinDetail}
                onAuthError={handleAuthError}
                notify={notify}
                refreshTrigger={refreshTrigger}
              />
            </ProtectedLayout>
          }
        />

        <Route
          path="/boards"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <Boards onAuthError={handleAuthError} notify={notify} />
            </ProtectedLayout>
          }
        />

        <Route
          path="/boards/:boardId"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <BoardDetail
                onOpenSaveModal={setSaveModalPin}
                onOpenPinDetail={handleOpenPinDetail}
                onAuthError={handleAuthError}
                notify={notify}
                refreshTrigger={refreshTrigger}
              />
            </ProtectedLayout>
          }
        />

        <Route
          path="/create"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <CreatePin onAuthError={handleAuthError} notify={notify} />
            </ProtectedLayout>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <Dashboard onAuthError={handleAuthError} />
            </ProtectedLayout>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedLayout
              user={user}
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
              onLogout={handleLogout}
            >
              <Profile user={user} />
            </ProtectedLayout>
          }
        />

        <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
      </Routes>

      {detailModalState && (
        <PinDetailModal
          pin={detailModalState.pin}
          onClose={() => setDetailModalState(null)}
          onSave={(pin) => setSaveModalPin(pin)}
          onLike={handleDetailLike}
          onShare={handleDetailShare}
          onRemoveFromBoard={detailModalState.onRemoveFromBoard}
        />
      )}

      {saveModalPin && (
        <SavePinModal
          pin={saveModalPin}
          onClose={() => setSaveModalPin(null)}
          onSaved={() => setRefreshTrigger((n) => n + 1)}
          onRemoved={() => setRefreshTrigger((n) => n + 1)}
          onAuthError={handleAuthError}
          notify={notify}
        />
      )}

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
