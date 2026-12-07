import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusSquare, Image as ImageIcon } from "lucide-react";
import { api } from "../lib/api";
import {
  extractArray,
  FALLBACK_PIN_IMAGE,
  getCategoryId,
  getCategoryName,
} from "../lib/normalize";

export default function CreatePin({ onAuthError, notify }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [previewError, setPreviewError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await api.getCategories();
        if (active) setCategories(extractArray(res, ["categories"]));
      } catch (err) {
        if (err?.isAuthError) onAuthError?.();
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, [onAuthError]);

  const toggleCategory = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId)
        ? prev.filter((id) => id !== catId)
        : [...prev, catId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (selectedCategories.length === 0) {
      setError("Please select at least one category for this pin.");
      return;
    }
    setSubmitting(true);
    try {
      await api.createPin({
        title: title.trim(),
        description: description.trim(),
        media_url: mediaUrl.trim(),
        category_ids: selectedCategories,
      });
      notify?.("Pin published to the studio catalog.", "success");
      navigate("/explore");
    } catch (err) {
      if (err?.isAuthError) {
        onAuthError?.();
        return;
      }
      setError(err.message || "Could not create pin.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Create Pin</h1>
          <p className="page-subtitle">
            Add a new visual reference by providing an image URL and tagging
            relevant studio categories.
          </p>
        </div>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="create-pin-layout">
        <form className="panel-card form-stack" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="pin-title" className="form-label">
              Pin Title
            </label>
            <input
              id="pin-title"
              type="text"
              className="form-input"
              placeholder="Sunlit Travertine Entryway"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="pin-url" className="form-label">
              Image URL
            </label>
            <input
              id="pin-url"
              type="url"
              className="form-input"
              placeholder="https://images.unsplash.com/..."
              value={mediaUrl}
              onChange={(e) => {
                setMediaUrl(e.target.value);
                setPreviewError(false);
              }}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="pin-desc" className="form-label">
              Description
            </label>
            <textarea
              id="pin-desc"
              className="form-textarea"
              placeholder="Describe the materials, mood, or design inspiration..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Categories (select one or more)</span>
            <div className="category-checkbox-grid">
              {categories.map((cat) => {
                const id = getCategoryId(cat);
                const name = getCategoryName(cat);
                const selected = selectedCategories.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    className={`category-choice ${selected ? "selected" : ""}`}
                    onClick={() => toggleCategory(id)}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ alignSelf: "flex-start", marginTop: "6px" }}
          >
            <PlusSquare size={16} />
            <span>{submitting ? "Publishing..." : "Publish Pin"}</span>
          </button>
        </form>

        <aside className="panel-card">
          <h3 className="panel-title">Live Preview</h3>
          <p className="panel-sub">
            Verify how your image renders before saving to the database.
          </p>

          <div
            style={{
              borderRadius: "14px",
              overflow: "hidden",
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-ivory-soft)",
              minHeight: "260px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {mediaUrl.trim() ? (
              <img
                src={previewError ? FALLBACK_PIN_IMAGE : mediaUrl.trim()}
                alt={title || "Pin preview"}
                style={{ width: "100%", height: "auto", objectFit: "cover" }}
                onError={() => setPreviewError(true)}
              />
            ) : (
              <div
                style={{
                  textAlign: "center",
                  color: "var(--text-subtle)",
                  padding: "32px",
                }}
              >
                <ImageIcon size={32} style={{ margin: "0 auto 8px" }} />
                <p style={{ fontSize: "13px" }}>
                  Paste an image URL to preview
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
