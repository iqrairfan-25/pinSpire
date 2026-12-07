import React, { useEffect, useState } from "react";
import {
  Image,
  FolderKanban,
  Bookmark,
  Activity,
  Search,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";

export default function Dashboard({ onAuthError }) {
  const [stats, setStats] = useState(null);
  const [topCategories, setTopCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        const res = await api.dashboard();
        if (!active) return;
        const statistics =
          res?.statistics || res?.dashboard || res?.stats || res?.data || res;
        setStats(statistics);
        setTopCategories(
          Array.isArray(res?.top_categories)
            ? res.top_categories
            : Array.isArray(statistics?.top_categories)
            ? statistics.top_categories
            : []
        );
      } catch (err) {
        if (err?.isAuthError) {
          onAuthError?.();
          return;
        }
        if (active) setError(err.message || "Failed to load analytics.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [onAuthError]);

  const metricCards = stats
    ? [
        {
          label: "Total Active Pins",
          value: stats.TotalActivePins ?? stats.total_active_pins ?? stats.total_pins ?? 0,
          icon: Image,
        },
        {
          label: "Total Boards",
          value: stats.TotalBoards ?? stats.total_boards ?? 0,
          icon: FolderKanban,
        },
        {
          label: "Total Saved Pins",
          value: stats.TotalSavedPins ?? stats.total_saved_pins ?? 0,
          icon: Bookmark,
        },
        {
          label: "Total Interactions",
          value: stats.TotalInteractions ?? stats.total_interactions ?? 0,
          icon: Activity,
        },
        {
          label: "Total Searches",
          value: stats.TotalSearches ?? stats.total_searches ?? 0,
          icon: Search,
        },
        {
          label: "Recommendation Runs",
          value:
            stats.TotalRecommendations ??
            stats.total_recommendation_runs ??
            stats.total_feed_runs ??
            0,
          icon: Sparkles,
        },
      ]
    : [];

  const maxCategoryCount = topCategories.reduce((max, item) => {
    const val = Number(
      item.InteractionCount ?? item.interaction_count ?? item.count ?? item.total ?? 0
    );
    return val > max ? val : max;
  }, 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Studio Analytics</h1>
          <p className="page-subtitle">
            Live database metrics across pins, boards, interactions, searches,
            and recommendation runs.
          </p>
        </div>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {loading ? (
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="stat-card">
              <div className="skeleton-shimmer" style={{ height: "38px", width: "38px", borderRadius: "10px" }} />
              <div className="skeleton-shimmer" style={{ height: "32px", width: "60%", borderRadius: "8px" }} />
              <div className="skeleton-shimmer" style={{ height: "14px", width: "80%", borderRadius: "6px" }} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="stats-grid">
            {metricCards.map(({ label, value, icon: Icon }) => (
              <div key={label} className="stat-card">
                <span className="stat-icon">
                  <Icon size={18} />
                </span>
                <div className="stat-value">{Number(value).toLocaleString()}</div>
                <div className="stat-label">{label}</div>
              </div>
            ))}
          </div>

          <section className="panel-card">
            <h2 className="panel-title">Top Categories by Interaction Activity</h2>
            <p className="panel-sub">
              Category engagement computed directly from recorded MySQL
              interactions.
            </p>

            {topCategories.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
                No category interaction data recorded yet. Like, click, or share
                pins to populate this chart.
              </p>
            ) : (
              <div className="chart-list">
                {topCategories.map((cat, idx) => {
                  const name =
                    cat.CategoryName ||
                    cat.category_name ||
                    cat.name ||
                    `Category ${idx + 1}`;
                  const count = Number(
                    cat.InteractionCount ??
                      cat.interaction_count ??
                      cat.count ??
                      cat.total ??
                      0
                  );
                  const pct = Math.max(4, Math.round((count / maxCategoryCount) * 100));
                  return (
                    <div key={`${name}-${idx}`} className="chart-row">
                      <span style={{ fontWeight: 600 }}>{name}</span>
                      <div className="chart-track">
                        <div className="chart-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span
                        style={{
                          textAlign: "right",
                          fontWeight: 600,
                          color: "var(--text-muted)",
                        }}
                      >
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
