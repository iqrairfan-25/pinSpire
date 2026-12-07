const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost/pinterest-backend/api";

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }

  get isAuthError() {
    return this.status === 401;
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  if (config.body && typeof config.body !== "string") {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);
  const contentType = response.headers.get("content-type") || "";

  let payload = null;
  if (contentType.includes("application/json")) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => "");
    payload = text ? { message: text } : null;
  }

  if (!response.ok || payload?.success === false || payload?.ok === false) {
    const message =
      payload?.error ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  register(body) {
    return request("/register.php", {
      method: "POST",
      body: {
        username: body.username,
        email: body.email,
        password: body.password,
        display_name: body.display_name,
      },
    });
  },

  login(body) {
    return request("/login.php", {
      method: "POST",
      body: {
        login: body.login,
        password: body.password,
      },
    });
  },

  logout() {
    return request("/logout.php", {
      method: "POST",
    });
  },

  me() {
    return request("/me.php", {
      method: "GET",
    });
  },

  dashboard() {
    return request("/dashboard.php", {
      method: "GET",
    });
  },

  getPins(params = {}) {
    return request(`/pins.php${buildQueryString(params)}`, {
      method: "GET",
    });
  },

  createPin(body) {
    return request("/pins.php", {
      method: "POST",
      body: {
        title: body.title,
        description: body.description,
        media_url: body.media_url,
        category_ids: body.category_ids,
      },
    });
  },

  getCategories() {
    return request("/categories.php", {
      method: "GET",
    });
  },

  getBoards() {
    return request("/boards.php", {
      method: "GET",
    });
  },

  createBoard(body) {
    return request("/boards.php", {
      method: "POST",
      body: {
        board_name: body.board_name,
        description: body.description,
        is_private: Boolean(body.is_private),
      },
    });
  },

  getBoardPins(boardId) {
    return request(`/board-pins.php${buildQueryString({ board_id: boardId })}`, {
      method: "GET",
    });
  },

  savePin(boardId, pinId) {
    return request("/board-pins.php", {
      method: "POST",
      body: {
        board_id: boardId,
        pin_id: pinId,
      },
    });
  },

  removePin(boardId, pinId) {
    return request(
      `/board-pins.php${buildQueryString({ board_id: boardId, pin_id: pinId })}`,
      {
        method: "DELETE",
      }
    );
  },

  recordInteraction(pinId, interactionType) {
    return request("/interactions.php", {
      method: "POST",
      body: {
        pin_id: pinId,
        interaction_type: interactionType,
      },
    });
  },

  search(query) {
    return request("/search.php", {
      method: "POST",
      body: {
        query,
      },
    });
  },

  generateFeed() {
    return request("/generate-feed.php", {
      method: "POST",
    });
  },

  getFeed(params = { page: 1, limit: 24 }) {
    return request(`/feed.php${buildQueryString(params)}`, {
      method: "GET",
    });
  },

  discover(body = {}) {
    return request("/discover.php", {
      method: "POST",
      body: {
        query: body.query || "",
        category_id: body.category_id ?? null,
        page: body.page ?? 1,
      },
    });
  },

  getLiveUpdates(since) {
    return request(`/live-updates.php${buildQueryString({ since })}`, {
      method: "GET",
    });
  },
};

export function getPinFallbackImageUrl(pinId) {
  if (!pinId) return "";
  return `${API_BASE_URL}/image.php?pin_id=${encodeURIComponent(String(pinId))}`;
}
