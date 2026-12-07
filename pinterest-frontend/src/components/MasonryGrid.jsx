import React from "react";
import PinCard from "./PinCard";
import { getPinId, normalizePin } from "../lib/normalize";

export default function MasonryGrid({
  pins = [],
  onSave,
  onLike,
  onShare,
  onOpenDetail,
  onImpression,
  onRemoveFromBoard,
  showRecommendationMeta = false,
}) {
  return (
    <div className="masonry-grid">
      {pins.map((rawPin) => {
        const pin = normalizePin(rawPin);
        return (
          <PinCard
            key={getPinId(pin) ?? pin.media_url ?? pin.title}
            pin={pin}
            onSave={onSave}
            onLike={onLike}
            onShare={onShare}
            onOpenDetail={onOpenDetail}
            onImpression={onImpression}
            onRemoveFromBoard={onRemoveFromBoard}
            showRecommendationMeta={showRecommendationMeta}
          />
        );
      })}
    </div>
  );
}
