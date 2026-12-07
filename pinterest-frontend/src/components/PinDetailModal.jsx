import React, { useEffect, useState } from "react";
import {
  X,
  Bookmark,
  Heart,
  Share2,
  Sparkles,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { getPinFallbackImageUrl } from "../lib/api";
import { FALLBACK_PIN_IMAGE, getPinCategories, getPinId } from "../lib/normalize";

export default function PinDetailModal({
  pin,
  onClose,
  onSave,
  onLike,
  onShare,
  onRemoveFromBoard,
}) {
  const pinId = getPinId(pin);
  const [imgSrc, setImgSrc] = useState(
    pin.media_url || getPinFallbackImageUrl(pinId)
  );
  const [triedBackendHeal, setTriedBackendHeal] = useState(false);
  const [liked, setLiked] = useState(Boolean(pin.is_liked || pin.liked));

  useEffect(() => {
    setImgSrc(pin.media_url || getPinFallbackImageUrl(pinId));
    setTriedBackendHeal(false);
  }, [pin.media_url, pinId]);

  const categories = getPinCategories(pin);
  const hasRecMeta =
    pin.relevance_score !== undefined || Boolean(pin.recommendation_reason);
  const creatorLabel = pin.attribution_name || pin.creator_name;

  const handleImageError = () => {
    if (!triedBackendHeal && pinId) {
      setTriedBackendHeal(true);
      const healUrl = getPinFallbackImageUrl(pinId);
      if (imgSrc !== healUrl) {
        setImgSrc(healUrl);
        return;
      }
    }
    if (imgSrc !== FALLBACK_PIN_IMAGE) {
      setImgSrc(FALLBACK_PIN_IMAGE);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pin-lightbox"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pin-detail-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pin-lightbox-media">
          <img
            src={imgSrc}
            alt={pin.title || "Pin detail"}
            referrerPolicy="no-referrer"
            onError={handleImageError}
          />
        </div>

        <div className="pin-lightbox-info">
          <div className="pin-lightbox-top">
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onSave?.(pin)}
              >
                <Bookmark size={15} />
                <span>Save</span>
              </button>

              <button
                type="button"
                className={`btn btn-secondary ${liked ? "is-liked" : ""}`}
                onClick={() => {
                  setLiked((prev) => !prev);
                  onLike?.(pinId);
                }}
              >
                <Heart size={15} fill={liked ? "currentColor" : "none"} />
                <span>{liked ? "Liked" : "Like"}</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onShare?.(pin)}
              >
                <Share2 size={15} />
                <span>Share</span>
              </button>

              {onRemoveFromBoard && (
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  onClick={() => {
                    onRemoveFromBoard(pinId);
                    onClose();
                  }}
                >
                  <Trash2 size={15} />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <button
              type="button"
              className="collapse-btn"
              onClick={onClose}
              aria-label="Close pin detail"
            >
              <X size={16} />
            </button>
          </div>

          {categories.length > 0 && (
            <div className="pin-categories" style={{ marginTop: "18px" }}>
              {categories.map((cat) => (
                <span key={cat.id} className="pin-category-tag">
                  {cat.name}
                </span>
              ))}
            </div>
          )}

          <h2 id="pin-detail-title" className="pin-lightbox-title">
            {pin.title || "Untitled Pin"}
          </h2>

          <p className="pin-lightbox-desc">
            {pin.description || "Curated visual inspiration from PINSPIRE."}
          </p>

          {(creatorLabel || pin.source_provider || pin.attribution_url) && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "10px",
                fontSize: "12px",
                color: "var(--text-muted)",
                padding: "10px 12px",
                borderRadius: "10px",
                background: "var(--bg-ivory)",
                marginBottom: "14px",
              }}
            >
              {pin.source_provider && (
                <span
                  style={{
                    padding: "2px 8px",
                    borderRadius: "999px",
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    fontWeight: 600,
                    textTransform: "capitalize",
                  }}
                >
                  {pin.source_provider}
                </span>
              )}
              {creatorLabel && <span>By {creatorLabel}</span>}
              {pin.attribution_url && (
                <a
                  href={pin.attribution_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    marginLeft: "auto",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    color: "var(--accent-terracotta-hover)",
                    fontWeight: 600,
                  }}
                >
                  <span>Source</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          )}

          {hasRecMeta && (
            <div className="pin-rec-panel" style={{ marginTop: "auto" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Sparkles size={14} style={{ color: "var(--accent-terracotta)" }} />
                <span className="pin-rec-score">
                  {pin.relevance_score !== undefined && pin.relevance_score !== null
                    ? `Relevance Score: ${Number(pin.relevance_score).toFixed(2)}`
                    : "Recommended For You"}
                </span>
              </div>
              {pin.recommendation_reason && (
                <span>{pin.recommendation_reason}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
