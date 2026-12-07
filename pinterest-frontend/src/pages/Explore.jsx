import React, { useCallback, useEffect, useState } from "react";
import { Search, PlusCircle, Compass } from "lucide-react";
import { api } from "../lib/api";
import { extractArray } from "../lib/normalize";
import CategoryFilters from "../components/CategoryFilters";
import MasonryGrid from "../components/MasonryGrid";
import LoadingSkeleton from "../components/LoadingSkeleton";

export default function Explore({
  onOpenSaveModal,
  onOpenPinDetail,
  onAuthError,
  notify,
  refreshTrigger,
}) {
  const [pins, setPins] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [error, setError] = useState("");

  const loadExplore = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { limit: 24 };
      if (selectedCategoryId) params.category_id = selectedCategoryId;
      if (submittedKeyword) params.q = submittedKeyword;

      const [catRes, pinRes] = await Promise.all([
        api.getCategories(),
        api.getPins(params),
      ]);
      setCategories(extractArray(catRes, ["categories"]));
      setPins(extractArray(pinRes, ["pins"]));
      setNextCursor(pinRes?.next_cursor ?? null);
      setHasMore(Boolean(pinRes?.has_more));
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      setError(err.message || "Failed to load pins.");
    } finally {
      setLoading(false);
    }
  }, [selectedCategoryId, submittedKeyword, onAuthError]);

  useEffect(() => {
    loadExplore();
  }, [loadExplore, refreshTrigger]);

  const handleLoadMore = async () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const params = { limit: 24, before_id: nextCursor };
      if (selectedCategoryId) params.category_id = selectedCategoryId;
      if (submittedKeyword) params.q = submittedKeyword;

      const pinRes = await api.getPins(params);
      const morePins = extractArray(pinRes, ["pins"]);
      if (morePins.length > 0) {
        setPins((prev) => [...prev, ...morePins]);
      }
      setNextCursor(pinRes?.next_cursor ?? null);
      setHasMore(Boolean(pinRes?.has_more));
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      notify?.(err.message || "Could not load more pins.", "error");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleDiscoverFresh = async () => {
    setDiscovering(true);
    try {
      const res = await api.discover({
        query: submittedKeyword,
        category_id: selectedCategoryId,
        page: discoverPage,
      });
      setDiscoverPage((p) => p + 1);
      if (res?.imported_count > 0) {
        notify?.(`Imported ${res.imported_count} fresh Pins.`, "success");
        await loadExplore();
      } else {
        notify?.(res?.message || "No new pins imported.", "info");
      }
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      notify?.(err.message || "Could not discover fresh pins.", "error");
    } finally {
      setDiscovering(false);
    }
  };

  const handleKeywordSubmit = (e) => {
    e.preventDefault();
    setSubmittedKeyword(keyword.trim());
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
      <div className="page-header">
        <div>
          <h1 className="page-title">Explore All Pins</h1>
          <p className="page-subtitle">
            Discover every active pin in the catalog, filtered by category or
            keyword.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <form
            onSubmit={handleKeywordSubmit}
            style={{ display: "flex", gap: "8px", alignItems: "center" }}
          >
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-subtle)",
                }}
              />
              <input
                type="search"
                className="form-input"
                style={{ paddingLeft: "36px", borderRadius: "999px", width: "220px" }}
                placeholder="Filter by keyword..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary">
              Filter
            </button>
          </form>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDiscoverFresh}
            disabled={discovering}
          >
            <Compass size={16} />
            <span>{discovering ? "Discovering..." : "Discover Fresh"}</span>
          </button>
        </div>
      </div>

      <CategoryFilters
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
      />

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <LoadingSkeleton count={10} />
      ) : pins.length === 0 ? (
        <div className="empty-state">
          <h3>Nothing Matches Your Filter</h3>
          <p>Try clearing your keyword, selecting another category, or importing fresh pins.</p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSelectedCategoryId(null);
                setKeyword("");
                setSubmittedKeyword("");
              }}
            >
              Reset Filters
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDiscoverFresh}
              disabled={discovering}
            >
              <Compass size={16} />
              <span>Discover Fresh</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <MasonryGrid
            pins={pins}
            onSave={onOpenSaveModal}
            onLike={(pinId) => handleRecordInteraction(pinId, "like")}
            onShare={handleShare}
            onOpenDetail={(pin) => onOpenPinDetail?.(pin)}
          />

          {hasMore && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: "28px" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                <PlusCircle size={16} />
                <span>{loadingMore ? "Loading more..." : "Load More Pictures"}</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
