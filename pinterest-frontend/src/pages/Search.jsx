import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search as SearchIcon, History } from "lucide-react";
import { api } from "../lib/api";
import { extractArray } from "../lib/normalize";
import MasonryGrid from "../components/MasonryGrid";
import LoadingSkeleton from "../components/LoadingSkeleton";

export default function Search({
  onOpenSaveModal,
  onOpenPinDetail,
  onAuthError,
  notify,
  refreshTrigger,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [pins, setPins] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(Boolean(initialQuery));
  const [error, setError] = useState("");

  const runSearch = useCallback(
    async (q) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      setLoading(true);
      setHasSearched(true);
      setError("");
      try {
        const res = await api.search(trimmed);
        setPins(extractArray(res, ["pins", "results"]));
        const serverHistory = extractArray(res, ["search_history", "history"]);
        if (serverHistory.length > 0) {
          setHistory(serverHistory);
        }
      } catch (err) {
        if (err?.isAuthError) {
          onAuthError?.();
          return;
        }
        setError(err.message || "Search failed. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [onAuthError]
  );

  useEffect(() => {
    const q = searchParams.get("q") || "";
    setQueryInput(q);
    if (q.trim()) {
      runSearch(q);
    }
  }, [searchParams, runSearch, refreshTrigger]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed) return;
    setSearchParams({ q: trimmed });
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
      <section className="search-hero">
        <h1 className="page-title">Search Inspiration</h1>
        <p className="page-subtitle">
          Search across pin titles, descriptions, and categories. Every query is
          recorded in your studio search history.
        </p>

        <form className="search-wide-form" onSubmit={handleSubmit}>
          <input
            type="search"
            className="search-wide-input"
            placeholder="Try minimalist ceramics, warm oak kitchen, editorial typography..."
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            aria-label="Search query"
          />
          <button type="submit" className="btn btn-primary">
            <SearchIcon size={16} />
            <span>Search</span>
          </button>
        </form>

        {history.length > 0 && (
          <div className="history-chips" aria-label="Recent searches">
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "12px",
                color: "var(--text-subtle)",
                marginRight: "4px",
              }}
            >
              <History size={14} /> Recent:
            </span>
            {history.map((item, idx) => {
              const term =
                typeof item === "string"
                  ? item
                  : item.query_text || item.search_query || item.query || "";
              if (!term) return null;
              return (
                <button
                  key={`${term}-${idx}`}
                  type="button"
                  className="category-pill"
                  onClick={() => setSearchParams({ q: term })}
                >
                  {term}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <LoadingSkeleton count={10} />
      ) : !hasSearched ? (
        <div className="empty-state">
          <h3>Start Exploring</h3>
          <p>
            Enter a keyword above to discover pins curated in the MySQL
            database.
          </p>
        </div>
      ) : pins.length === 0 ? (
        <div className="empty-state">
          <h3>No Results for "{searchParams.get("q")}"</h3>
          <p>
            Try broader keywords or browse categories in Explore to find related
            visuals.
          </p>
        </div>
      ) : (
        <MasonryGrid
          pins={pins}
          onSave={onOpenSaveModal}
          onLike={(pinId) => handleRecordInteraction(pinId, "like")}
          onShare={handleShare}
          onOpenDetail={(pin) => onOpenPinDetail?.(pin)}
        />
      )}
    </div>
  );
}
