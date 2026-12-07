import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, RefreshCw, Compass, PlusCircle, Bell } from "lucide-react";
import { api } from "../lib/api";
import {
  extractArray,
  formatSqlDateTime,
  getCategoryId,
  getCategoryName,
  getPinCategories,
} from "../lib/normalize";
import CategoryFilters from "../components/CategoryFilters";
import MasonryGrid from "../components/MasonryGrid";
import LoadingSkeleton from "../components/LoadingSkeleton";

export default function Home({
  onOpenSaveModal,
  onOpenPinDetail,
  onAuthError,
  notify,
  refreshTrigger,
}) {
  const [activeTab, setActiveTab] = useState("for-you");
  const [feedPins, setFeedPins] = useState([]);
  const [feedPage, setFeedPage] = useState(1);
  const [feedHasMore, setFeedHasMore] = useState(false);
  const [generatedAt, setGeneratedAt] = useState(null);

  const [explorePins, setExplorePins] = useState([]);
  const [exploreCursor, setExploreCursor] = useState(null);
  const [exploreHasMore, setExploreHasMore] = useState(false);

  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [liveUpdateCount, setLiveUpdateCount] = useState(0);
  const [error, setError] = useState("");

  const lastCheckedRef = useRef(formatSqlDateTime(new Date()));
  const reportedImpressionsRef = useRef(new Set());

  const loadForYou = useCallback(
    async (regenerate = false) => {
      setLoading(true);
      setError("");
      try {
        if (regenerate) {
          await api.generateFeed();
        }
        const [catRes, feedRes] = await Promise.all([
          api.getCategories(),
          api.getFeed({ page: 1, limit: 24 }),
        ]);

        setCategories(extractArray(catRes, ["categories"]));
        let items = extractArray(feedRes, ["feed", "pins", "recommendations"]);

        if (!regenerate && items.length === 0) {
          await api.generateFeed();
          const freshRes = await api.getFeed({ page: 1, limit: 24 });
          items = extractArray(freshRes, ["feed", "pins", "recommendations"]);
          setGeneratedAt(freshRes?.generated_at ?? null);
          setFeedHasMore(Boolean(freshRes?.has_more));
        } else {
          setGeneratedAt(feedRes?.generated_at ?? null);
          setFeedHasMore(Boolean(feedRes?.has_more));
        }

        reportedImpressionsRef.current = new Set();
        setFeedPage(1);
        setFeedPins(items);
        setLiveUpdateCount(0);
        lastCheckedRef.current = formatSqlDateTime(new Date());
      } catch (err) {
        if (err?.isAuthError) {
          onAuthError?.();
          return;
        }
        setError(err.message || "Failed to load your inspiration feed.");
      } finally {
        setLoading(false);
      }
    },
    [onAuthError]
  );

  const loadExploreTab = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { limit: 24 };
      if (selectedCategoryId) params.category_id = selectedCategoryId;

      const [catRes, pinRes] = await Promise.all([
        api.getCategories(),
        api.getPins(params),
      ]);
      setCategories(extractArray(catRes, ["categories"]));
      setExplorePins(extractArray(pinRes, ["pins"]));
      setExploreCursor(pinRes?.next_cursor ?? null);
      setExploreHasMore(Boolean(pinRes?.has_more));
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      setError(err.message || "Failed to load pins.");
    } finally {
      setLoading(false);
    }
  }, [selectedCategoryId, onAuthError]);

  useEffect(() => {
    if (activeTab === "for-you") {
      loadForYou(false);
    } else {
      loadExploreTab();
    }
  }, [activeTab, loadForYou, loadExploreTab, refreshTrigger]);

  // Poll live-updates.php every 45 seconds without disrupting scroll
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await api.getLiveUpdates(lastCheckedRef.current);
        if (res?.new_count > 0) {
          setLiveUpdateCount(res.new_count);
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 45000);
    return () => clearInterval(timer);
  }, []);

  const handleGenerateFeed = async () => {
    setGenerating(true);
    try {
      await loadForYou(true);
      setActiveTab("for-you");
      notify?.("Personalized recommendations refreshed.", "success");
    } finally {
      setGenerating(false);
    }
  };

  const handleDiscoverFresh = async () => {
    setDiscovering(true);
    setError("");
    try {
      const res = await api.discover({
        category_id: selectedCategoryId,
        page: discoverPage,
      });
      setDiscoverPage((p) => p + 1);
      if (res?.imported_count > 0) {
        notify?.(`Imported ${res.imported_count} fresh Pins into MySQL.`, "success");
        if (activeTab === "for-you") {
          await loadForYou(true);
        } else {
          await loadExploreTab();
        }
      } else {
        notify?.(res?.message || "No new pins imported for this page.", "info");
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

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      if (activeTab === "for-you") {
        const nextPage = feedPage + 1;
        const res = await api.getFeed({ page: nextPage, limit: 24 });
        const more = extractArray(res, ["feed", "pins"]);
        if (more.length > 0) {
          setFeedPins((prev) => [...prev, ...more]);
          setFeedPage(nextPage);
        }
        setFeedHasMore(Boolean(res?.has_more));
      } else {
        if (!exploreCursor) return;
        const params = { limit: 24, before_id: exploreCursor };
        if (selectedCategoryId) params.category_id = selectedCategoryId;
        const res = await api.getPins(params);
        const more = extractArray(res, ["pins"]);
        if (more.length > 0) {
          setExplorePins((prev) => [...prev, ...more]);
        }
        setExploreCursor(res?.next_cursor ?? null);
        setExploreHasMore(Boolean(res?.has_more));
      }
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

  const handleRecordInteraction = async (pinId, interactionType) => {
    try {
      await api.recordInteraction(pinId, interactionType);
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
      }
    }
  };

  const handleImpression = useCallback(
    (pinId) => {
      if (!pinId || reportedImpressionsRef.current.has(pinId)) return;
      reportedImpressionsRef.current.add(pinId);
      api.recordInteraction(pinId, "impression").catch(() => {});
    },
    []
  );

  const handleShare = async (pin) => {
    const pinId = pin.pin_id ?? pin.PinID ?? pin.id;
    await handleRecordInteraction(pinId, "share");
    if (navigator.clipboard && pin.media_url) {
      navigator.clipboard.writeText(pin.media_url).catch(() => {});
    }
    notify?.(`Shared "${pin.title}"`, "success");
  };

  const selectedCategoryName = useMemo(() => {
    if (!selectedCategoryId) return null;
    const match = categories.find(
      (cat) => String(getCategoryId(cat)) === String(selectedCategoryId)
    );
    return match ? getCategoryName(match) : null;
  }, [categories, selectedCategoryId]);

  const displayedPins = useMemo(() => {
    const source = activeTab === "for-you" ? feedPins : explorePins;
    if (!selectedCategoryId || activeTab === "explore") return source;

    return source.filter((pin) => {
      const cats = getPinCategories(pin);
      return cats.some(
        (c) =>
          String(c.id) === String(selectedCategoryId) ||
          (selectedCategoryName &&
            c.name.toLowerCase() === selectedCategoryName.toLowerCase())
      );
    });
  }, [activeTab, feedPins, explorePins, selectedCategoryId, selectedCategoryName]);

  const canLoadMore = activeTab === "for-you" ? feedHasMore : exploreHasMore;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {activeTab === "for-you" ? "Curated For You" : "Explore Studio"}
          </h1>
          <p className="page-subtitle">
            {activeTab === "for-you"
              ? "Personalized visual discoveries ranked from your likes, saves, and browsing signals."
              : "Browse the full creative catalog across all studio categories."}
            {activeTab === "for-you" && generatedAt && (
              <span style={{ marginLeft: "8px", color: "var(--text-subtle)" }}>
                · Updated {generatedAt}
              </span>
            )}
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleDiscoverFresh}
            disabled={discovering}
          >
            <Compass size={16} />
            <span>{discovering ? "Discovering..." : "Discover Fresh Pins"}</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGenerateFeed}
            disabled={generating}
          >
            {generating ? (
              <RefreshCw size={16} className="spin" />
            ) : (
              <Sparkles size={16} />
            )}
            <span>
              {generating ? "Generating..." : "Generate Recommendations"}
            </span>
          </button>
        </div>
      </div>

      {liveUpdateCount > 0 && (
        <div
          className="alert-banner"
          style={{
            background: "var(--accent-sage-soft)",
            borderColor: "rgba(161, 170, 145, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", fontWeight: 500 }}>
            <Bell size={15} />
            {liveUpdateCount} new Pins are ready in your studio.
          </span>
          <button
            type="button"
            className="btn btn-sage"
            style={{ padding: "6px 14px", fontSize: "12px" }}
            onClick={() =>
              activeTab === "for-you" ? loadForYou(true) : loadExploreTab()
            }
          >
            Refresh Feed
          </button>
        </div>
      )}

      <div className="feed-toolbar">
        <div className="segmented-tabs" role="tablist" aria-label="Feed view">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "for-you"}
            className={`segmented-tab ${activeTab === "for-you" ? "active" : ""}`}
            onClick={() => setActiveTab("for-you")}
          >
            For You
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "explore"}
            className={`segmented-tab ${activeTab === "explore" ? "active" : ""}`}
            onClick={() => setActiveTab("explore")}
          >
            Explore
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
      ) : displayedPins.length === 0 ? (
        <div className="empty-state">
          <h3>No Pins Found</h3>
          <p>
            {activeTab === "for-you"
              ? "Discover fresh pins or generate recommendations to populate your feed."
              : "No pins match this category filter yet."}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDiscoverFresh}
            disabled={discovering}
          >
            <Compass size={16} />
            <span>Discover Fresh Pins</span>
          </button>
        </div>
      ) : (
        <>
          <MasonryGrid
            pins={displayedPins}
            onSave={onOpenSaveModal}
            onLike={(pinId) => handleRecordInteraction(pinId, "like")}
            onShare={handleShare}
            onOpenDetail={(pin) => onOpenPinDetail?.(pin)}
            onImpression={handleImpression}
            showRecommendationMeta={activeTab === "for-you"}
          />

          {canLoadMore && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: "28px" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                <PlusCircle size={16} />
                <span>{loadingMore ? "Loading more..." : "Load More Pins"}</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
