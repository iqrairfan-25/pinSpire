import React, { useEffect, useState } from "react";
import { X, Lock, Globe, Check, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { extractArray, getBoardId, getPinId, normalizeBoard } from "../lib/normalize";

export default function SavePinModal({
  pin,
  onClose,
  onSaved,
  onRemoved,
  onAuthError,
  notify,
}) {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingBoardId, setSavingBoardId] = useState(null);
  const [savedBoardIds, setSavedBoardIds] = useState(() => new Set());
  const [error, setError] = useState("");

  const pinId = getPinId(pin);

  useEffect(() => {
    let active = true;
    async function loadBoards() {
      setLoading(true);
      setError("");
      try {
        const res = await api.getBoards();
        if (!active) return;
        const list = extractArray(res, ["boards"]).map(normalizeBoard);
        setBoards(list);
      } catch (err) {
        if (err?.isAuthError) {
          onAuthError?.();
          return;
        }
        if (active) setError(err.message || "Could not load your boards.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBoards();
    return () => {
      active = false;
    };
  }, [onAuthError]);

  const handleSaveToBoard = async (board) => {
    const boardId = getBoardId(board);
    setSavingBoardId(boardId);
    setError("");
    try {
      await api.savePin(boardId, pinId);
      setSavedBoardIds((prev) => new Set(prev).add(boardId));
      notify?.(`Saved "${pin.title}" to ${board.board_name}`, "success");
      onSaved?.(boardId, pinId);
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      setError(err.message || "Failed to save pin to board.");
      notify?.(err.message || "Failed to save pin.", "error");
    } finally {
      setSavingBoardId(null);
    }
  };

  const handleRemoveFromBoard = async (board) => {
    const boardId = getBoardId(board);
    setSavingBoardId(boardId);
    setError("");
    try {
      await api.removePin(boardId, pinId);
      setSavedBoardIds((prev) => {
        const next = new Set(prev);
        next.delete(boardId);
        return next;
      });
      notify?.(`Removed from ${board.board_name}`, "success");
      onRemoved?.(boardId, pinId);
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      setError(err.message || "Failed to remove pin from board.");
    } finally {
      setSavingBoardId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-pin-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 id="save-pin-modal-title">Save to Board</h3>
          <button
            type="button"
            className="collapse-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "14px" }}>
          Choose a collection for <strong>{pin.title}</strong>
        </p>

        {error && <div className="alert-banner alert-error">{error}</div>}

        {loading ? (
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
            Loading your boards...
          </p>
        ) : boards.length === 0 ? (
          <div className="empty-state" style={{ padding: "28px 16px" }}>
            <h3>No Boards Yet</h3>
            <p>Create a board in My Boards first to organize your saved pins.</p>
          </div>
        ) : (
          <div className="board-select-list">
            {boards.map((board) => {
              const boardId = getBoardId(board);
              const isSaved = savedBoardIds.has(boardId);
              const isBusy = savingBoardId === boardId;
              return (
                <div key={boardId} className="board-select-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "14px" }}>
                      {board.board_name}
                    </div>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "12px",
                        color: "var(--text-subtle)",
                      }}
                    >
                      {board.is_private ? <Lock size={12} /> : <Globe size={12} />}
                      <span>{board.is_private ? "Private" : "Public"}</span>
                    </div>
                  </div>

                  {isSaved ? (
                    <div style={{ display: "flex", gap: "6px" }}>
                      <span className="btn btn-sage" style={{ padding: "7px 12px" }}>
                        <Check size={14} /> Saved
                      </span>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        style={{ padding: "7px 10px" }}
                        disabled={isBusy}
                        onClick={() => handleRemoveFromBoard(board)}
                        title="Remove from board"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: "7px 14px", fontSize: "13px" }}
                      disabled={isBusy}
                      onClick={() => handleSaveToBoard(board)}
                    >
                      {isBusy ? "Saving..." : "Save"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
