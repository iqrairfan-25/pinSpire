export function extractArray(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of [...keys, "data", "items", "results"]) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

export function extractUser(payload) {
  if (!payload || typeof payload !== "object") return null;
  const raw =
    payload.user && typeof payload.user === "object"
      ? payload.user
      : payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)
      ? payload.data
      : payload;

  if (
    raw.user_id ||
    raw.UserID ||
    raw.id ||
    raw.username ||
    raw.Username ||
    raw.email ||
    raw.Email
  ) {
    return {
      ...raw,
      user_id: raw.user_id ?? raw.UserID ?? raw.id,
      username: raw.username ?? raw.Username ?? "",
      email: raw.email ?? raw.Email ?? "",
      display_name: raw.display_name ?? raw.DisplayName ?? raw.username ?? raw.Username ?? "",
      joined_at: raw.joined_at ?? raw.JoinedAt ?? null,
    };
  }
  return null;
}

export function normalizePin(pin) {
  if (!pin || typeof pin !== "object") return pin;
  return {
    ...pin,
    pin_id: pin.pin_id ?? pin.PinID ?? pin.id,
    title: pin.title ?? pin.Title ?? "Untitled Pin",
    description: pin.description ?? pin.Description ?? "",
    media_url: pin.media_url ?? pin.MediaURL ?? "",
    created_at: pin.created_at ?? pin.CreatedAt ?? null,
    relevance_score: pin.relevance_score ?? pin.RelevanceScore,
    recommendation_reason: pin.recommendation_reason ?? pin.RecommendationReason ?? "",
    categories: pin.categories ?? pin.Categories ?? null,
    source_provider: pin.source_provider ?? pin.SourceProvider ?? "seed",
    external_id: pin.external_id ?? pin.ExternalID ?? null,
    attribution_name: pin.attribution_name ?? pin.AttributionName ?? "",
    attribution_url: pin.attribution_url ?? pin.AttributionURL ?? "",
    creator_name: pin.creator_name ?? pin.CreatorName ?? "",
  };
}

export function normalizeBoard(board) {
  if (!board || typeof board !== "object") return board;
  return {
    ...board,
    board_id: board.board_id ?? board.BoardID ?? board.id,
    board_name: board.board_name ?? board.BoardName ?? "Untitled Board",
    description: board.description ?? board.Description ?? "",
    is_private: Boolean(Number(board.is_private ?? board.IsPrivate ?? 0)),
    pin_count: board.pin_count ?? board.PinCount ?? board.pins_count ?? board.total_pins,
    created_at: board.created_at ?? board.CreatedAt ?? null,
  };
}

export function getPinId(pin) {
  return pin?.pin_id ?? pin?.PinID ?? pin?.id;
}

export function getBoardId(board) {
  return board?.board_id ?? board?.BoardID ?? board?.id;
}

export function getCategoryId(category) {
  return category?.category_id ?? category?.CategoryID ?? category?.id;
}

export function getCategoryName(category) {
  if (typeof category === "string") return category;
  return category?.category_name ?? category?.CategoryName ?? category?.name ?? "Curated";
}

export function getPinCategories(pin) {
  const rawCats = pin?.categories ?? pin?.Categories;
  if (Array.isArray(rawCats) && rawCats.length > 0) {
    return rawCats.map((cat) =>
      typeof cat === "string"
        ? { id: cat, name: cat }
        : {
            id: getCategoryId(cat) ?? getCategoryName(cat),
            name: getCategoryName(cat),
          }
    );
  }
  if (typeof rawCats === "string" && rawCats.trim() !== "") {
    return rawCats
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ id: name, name }));
  }
  if (pin?.category_name || pin?.CategoryName || pin?.category) {
    const name = pin.category_name || pin.CategoryName || pin.category;
    return [{ id: pin.category_id ?? pin.CategoryID ?? name, name }];
  }
  return [];
}

export function getUserInitials(user) {
  const source = user?.display_name || user?.DisplayName || user?.username || user?.Username || "P";
  const parts = String(source).trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatSqlDateTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

export const FALLBACK_PIN_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750" viewBox="0 0 600 750">
      <rect width="600" height="750" fill="#EFEAE2"/>
      <rect x="44" y="44" width="512" height="662" rx="20" fill="#F7F4EF" stroke="#D9D0C5" stroke-width="2"/>
      <circle cx="300" cy="315" r="46" fill="#E5DDD2"/>
      <path d="M235 415 L290 350 L335 395 L365 365 L410 415 Z" fill="#C87565" opacity="0.55"/>
      <text x="300" y="478" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#6F655E">Image unavailable</text>
      <text x="300" y="510" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#9A8F86">PINSPIRE Studio</text>
    </svg>`
  );
