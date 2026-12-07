import React from "react";

const SKELETON_HEIGHTS = [240, 320, 210, 290, 260, 340, 220, 280];

export default function LoadingSkeleton({ count = 8 }) {
  return (
    <div className="masonry-grid" aria-busy="true" aria-label="Loading pins">
      {Array.from({ length: count }).map((_, index) => {
        const height = SKELETON_HEIGHTS[index % SKELETON_HEIGHTS.length];
        return (
          <div key={index} className="skeleton-card">
            <div className="skeleton-shimmer" style={{ height: `${height}px` }} />
            <div className="skeleton-shimmer skeleton-line" style={{ width: "68%" }} />
            <div className="skeleton-shimmer skeleton-line" style={{ width: "44%" }} />
          </div>
        );
      })}
    </div>
  );
}
