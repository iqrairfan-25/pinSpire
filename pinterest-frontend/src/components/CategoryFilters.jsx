import React from "react";
import { getCategoryId, getCategoryName } from "../lib/normalize";

export default function CategoryFilters({
  categories = [],
  selectedCategoryId,
  onSelectCategory,
}) {
  return (
    <div className="category-strip" role="tablist" aria-label="Category filters">
      <button
        type="button"
        role="tab"
        aria-selected={!selectedCategoryId}
        className={`category-pill ${!selectedCategoryId ? "active" : ""}`}
        onClick={() => onSelectCategory(null)}
      >
        All
      </button>

      {categories.map((cat) => {
        const id = getCategoryId(cat);
        const name = getCategoryName(cat);
        const isActive = String(selectedCategoryId) === String(id);
        return (
          <button
            key={id ?? name}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`category-pill ${isActive ? "active" : ""}`}
            onClick={() => onSelectCategory(id)}
          >
            {name}
          </button>
        );
      })}
    </div>
  );
}
