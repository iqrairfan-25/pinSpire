import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Lock, Globe, X, ArrowUpRight } from "lucide-react";
import { api } from "../lib/api";
import { extractArray, getBoardId, normalizeBoard } from "../lib/normalize";

export default function Boards({ onAuthError, notify }) {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [boardName, setBoardName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadBoards = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getBoards();
      setBoards(extractArray(res, ["boards"]).map(normalizeBoard));
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      setError(err.message || "Could not load your boards.");
    } finally {
      setLoading(false);
    }
  }, [onAuthError]);

  useEffect(() => {
    loadBoards();
  }, [loadBoards]);

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!boardName.trim()) return;
    setCreating(true);
    try {
      await api.createBoard({
        board_name: boardName.trim(),
        description: description.trim(),
        is_private: isPrivate,
      });
      notify?.(`Board "${boardName.trim()}" created.`, "success");
      setBoardName("");
      setDescription("");
      setIsPrivate(false);
      setShowCreateModal(false);
      await loadBoards();
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      notify?.(err.message || "Failed to create board.", "error");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Boards</h1>
          <p className="page-subtitle">
            Organize saved pins into themed moodboards and private studio
            collections.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus size={16} />
          <span>Create Board</span>
        </button>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <div className="boards-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="board-card">
              <div className="skeleton-shimmer" style={{ height: "24px", width: "40%", borderRadius: "8px" }} />
              <div className="skeleton-shimmer" style={{ height: "18px", width: "75%", borderRadius: "8px" }} />
              <div className="skeleton-shimmer" style={{ height: "40px", width: "100%", borderRadius: "8px" }} />
            </div>
          ))}
        </div>
      ) : boards.length === 0 ? (
        <div className="empty-state">
          <h3>No Boards Created Yet</h3>
          <p>
            Create your first board to start collecting and curating visual
            references.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={16} />
            <span>Create Board</span>
          </button>
        </div>
      ) : (
        <div className="boards-grid">
          {boards.map((board) => {
            const id = getBoardId(board);
            const pinCount = board.pin_count;
            return (
              <Link key={id} to={`/boards/${id}`} className="board-card">
                <div className="board-card-top">
                  <span className="board-badge">
                    {board.is_private ? <Lock size={12} /> : <Globe size={12} />}
                    <span>{board.is_private ? "Private" : "Public"}</span>
                  </span>
                  <ArrowUpRight size={17} style={{ color: "var(--text-subtle)" }} />
                </div>

                <h3 className="board-title">{board.board_name}</h3>
                <p className="board-desc">
                  {board.description || "Curated visual collection"}
                </p>

                <div className="board-meta">
                  <span>
                    {pinCount !== undefined ? `${pinCount} Pins` : "Open collection"}
                  </span>
                  <span>View Board</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-board-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 id="create-board-title">Create New Board</h3>
              <button
                type="button"
                className="collapse-btn"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleCreateBoard}>
              <div className="form-field">
                <label htmlFor="board-name" className="form-label">
                  Board Name
                </label>
                <input
                  id="board-name"
                  type="text"
                  className="form-input"
                  placeholder="Warm Minimalist Interiors"
                  value={boardName}
                  onChange={(e) => setBoardName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="board-desc" className="form-label">
                  Description
                </label>
                <textarea
                  id="board-desc"
                  className="form-textarea"
                  placeholder="Notes on textures, lighting, and color harmony..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                />
                <span>Keep this board private</span>
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating}
                >
                  {creating ? "Creating..." : "Create Board"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
