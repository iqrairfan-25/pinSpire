import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Lock, Globe } from "lucide-react";
import { api } from "../lib/api";
import { extractArray, getBoardId, normalizeBoard } from "../lib/normalize";
import MasonryGrid from "../components/MasonryGrid";
import LoadingSkeleton from "../components/LoadingSkeleton";

export default function BoardDetail({
  onOpenSaveModal,
  onOpenPinDetail,
  onAuthError,
  notify,
  refreshTrigger,
}) {
  const { boardId } = useParams();
  const [board, setBoard] = useState(null);
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBoardPins = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pinsRes, boardsRes] = await Promise.all([
        api.getBoardPins(boardId),
        api.getBoards().catch(() => null),
      ]);
      setPins(extractArray(pinsRes, ["pins", "board_pins"]));
      if (pinsRes?.board && typeof pinsRes.board === "object") {
        setBoard(normalizeBoard(pinsRes.board));
      } else if (boardsRes) {
        const allBoards = extractArray(boardsRes, ["boards"]).map(normalizeBoard);
        const match = allBoards.find(
          (b) => String(getBoardId(b)) === String(boardId)
        );
        if (match) setBoard(match);
      }
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      setError(err.message || "Failed to load board pins.");
    } finally {
      setLoading(false);
    }
  }, [boardId, onAuthError]);

  useEffect(() => {
    loadBoardPins();
  }, [loadBoardPins, refreshTrigger]);

  const handleRemoveFromBoard = async (pinId) => {
    try {
      await api.removePin(boardId, pinId);
      notify?.("Removed pin from board.", "success");
      await loadBoardPins();
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      notify?.(err.message || "Could not remove pin.", "error");
    }
  };

  const handleRecordInteraction = async (pinId, interactionType) => {
    try {
      await api.recordInteraction(pinId, interactionType);
    } catch (err) {
      if (err?.isAuthError) onAuthError?.();
    }
  };

  const handleShare = async (pin) => {
    const pinId = pin.pin_id ?? pin.PinID ?? pin.id;
    await handleRecordInteraction(pinId, "share");
    if (navigator.clipboard && pin.media_url) {
      navigator.clipboard.writeText(pin.media_url).catch(() => {});
    }
    notify?.(`Shared "${pin.title}"`, "success");
  };

  return (
    <div>
      <div style={{ marginBottom: "14px" }}>
        <Link to="/boards" className="btn btn-ghost" style={{ paddingLeft: "8px" }}>
          <ArrowLeft size={16} />
          <span>Back to My Boards</span>
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
            <h1 className="page-title">{board?.board_name || "Board Collection"}</h1>
            {board && (
              <span className="board-badge">
                {board.is_private ? <Lock size={12} /> : <Globe size={12} />}
                <span>{board.is_private ? "Private" : "Public"}</span>
              </span>
            )}
          </div>
          <p className="page-subtitle">
            {board?.description || "Saved pins curated in this board."}
          </p>
        </div>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <LoadingSkeleton count={8} />
      ) : pins.length === 0 ? (
        <div className="empty-state">
          <h3>This Board Is Empty</h3>
          <p>
            Save pins from For You, Explore, or Search to populate this
            collection.
          </p>
          <Link to="/explore" className="btn btn-primary">
            Explore Pins
          </Link>
        </div>
      ) : (
        <MasonryGrid
          pins={pins}
          onSave={onOpenSaveModal}
          onLike={(pinId) => handleRecordInteraction(pinId, "like")}
          onShare={handleShare}
          onOpenDetail={(pin) => onOpenPinDetail?.(pin, handleRemoveFromBoard)}
          onRemoveFromBoard={handleRemoveFromBoard}
        />
      )}
    </div>
  );
}
