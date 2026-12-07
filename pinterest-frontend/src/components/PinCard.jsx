import React, { useEffect, useRef, useState } from "react";
import { Bookmark, Heart, Share2, Sparkles, Trash2 } from "lucide-react";
import { getPinFallbackImageUrl } from "../lib/api";
import { FALLBACK_PIN_IMAGE, getPinCategories, getPinId } from "../lib/normalize";

export default function PinCard({
  pin,
  onSave,
  onLike,
  onShare,
  onOpenDetail,
  onImpression,
  onRemoveFromBoard,
  showRecommendationMeta = false,
}) {
  const pinId = getPinId(pin);
  const [imgSrc, setImgSrc] = useState(
    pin.media_url || getPinFallbackImageUrl(pinId)
  );
  const [triedBackendHeal, setTriedBackendHeal] = useState(false);
  const [liked, setLiked] = useState(Boolean(pin.is_liked || pin.liked));
  const cardRef = useRef(null);

  useEffect(() => {
    setImgSrc(pin.media_url || getPinFallbackImageUrl(pinId));
    setTriedBackendHeal(false);
  }, [pin.media_url, pinId]);

  const categories = getPinCategories(pin);
  const hasRecMeta =
    showRecommendationMeta &&
    (pin.relevance_score !== undefined || pin.recommendation_reason);

  useEffect(() => {
    if (!onImpression || !pinId || !cardRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onImpression(pinId);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, [onImpression, pinId]);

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

  const handleLikeClick = (e) => {
    e.stopPropagation();
    setLiked((prev) => !prev);
    onLike?.(pinId);
  };

  const handleShareClick = (e) => {
    e.stopPropagation();
    onShare?.(pin);
  };

  const handleSaveClick = (e) => {
    e.stopPropagation();
    onSave?.(pin);
  };

  const handleOpen = () => {
    onOpenDetail?.(pin);
  };

  return (
    <article ref={cardRef} className="pin-card pin-card-visual">
      <div className="pin-media-wrap" onClick={handleOpen}>
        <img
          src={imgSrc}
          alt={pin.title || "Curated pin"}
          className="pin-media-img"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleImageError}
        />

        <div className="pin-overlay">
          <div className="pin-overlay-top">
            {categories[0] ? (
              <span className="pin-overlay-cat">{categories[0].name}</span>
            ) : (
              <span />
            )}

            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              {onRemoveFromBoard && (
                <button
                  type="button"
                  className="pin-icon-btn"
                  title="Remove from board"
                  aria-label="Remove pin from board"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveFromBoard(pinId);
                  }}
                >
                  <Trash2 size={15} />
                </button>
              )}
              <button
                type="button"
                className="pin-save-btn"
                onClick={handleSaveClick}
              >
                <Bookmark size={14} />
                <span>Save</span>
              </button>
            </div>
          </div>

          <div className="pin-overlay-actions">
            <button
              type="button"
              className={`pin-icon-btn ${liked ? "liked" : ""}`}
              onClick={handleLikeClick}
              aria-label="Like pin"
              title="Like"
            >
              <Heart size={15} fill={liked ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              className="pin-icon-btn"
              onClick={handleShareClick}
              aria-label="Share pin"
              title="Share"
            >
              <Share2 size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className="pin-caption-row" onClick={handleOpen}>
        <h3 className="pin-caption-title">{pin.title || "Untitled Pin"}</h3>
        {hasRecMeta && (
          <span
            className="pin-rec-dot"
            title={
              pin.recommendation_reason ||
              `Relevance: ${Number(pin.relevance_score || 0).toFixed(2)}`
            }
          >
            <Sparkles size={13} />
          </span>
        )}
      </div>
    </article>
  );
}
