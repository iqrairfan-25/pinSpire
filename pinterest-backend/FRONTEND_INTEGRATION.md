# React integration notes

The original React frontend was not included in the uploaded ZIP, so these are the exact API changes the frontend needs. Keep your existing visual design; wire these behaviours into your current feed components.

## API helper

```js
const API_BASE = "http://localhost/pinterest-backend/api";

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}/${path}`, {
    credentials: "include",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json();
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}
```

## Open the Home feed

```js
export async function loadHomeFeed() {
  await apiRequest("generate-feed.php", { method: "POST" });
  return apiRequest("feed.php?page=1&limit=24");
}
```

Keep `recommendation_id` and `generated_at` in state so the UI can show when the feed was last refreshed. For Load More, request the next feed page:

```js
export async function loadFeedPage(page) {
  return apiRequest(`feed.php?page=${page}&limit=24`);
}
```

Append `data.feed` to the existing array; do not replace the entire grid when loading the next page.

## Record interactions

```js
export function recordPinInteraction(pinId, interactionType) {
  return apiRequest("interactions.php", {
    method: "POST",
    body: JSON.stringify({ pin_id: pinId, interaction_type: interactionType }),
  });
}
```

Call it for `view`, `like`, `hide`, and `share` when the matching action occurs. Call `impression` only when the card is actually visible in the viewport. Keep a `Set` of Pin IDs already reported during the current feed session so rerenders do not create repeated impression rows.

After a meaningful action such as like, hide, or saving to a board, regenerate the feed and reload page 1. Debounce rapid user actions so the app does not create a new recommendation snapshot for every click in a burst.

## Import fresh content on demand

```js
export async function discoverMore(query = "", categoryId = null, page = 1) {
  return apiRequest("discover.php", {
    method: "POST",
    body: JSON.stringify({ query, category_id: categoryId, page }),
  });
}
```

Use a “Discover fresh Pins” or category refresh action. When `imported_count` is greater than zero, call `loadHomeFeed()` to bring the new records into the recommendation ranking. The server stores imported images in MySQL and prevents reimporting the same Pixabay image.

## Live update polling

Poll `live-updates.php` every 30–60 seconds using a timestamp in `YYYY-MM-DD HH:MM:SS` format. When `new_count` is greater than zero, show a small banner such as “12 new Pins are ready — Refresh”. Avoid replacing the feed automatically while the person is scrolling.

## Explore / all-Pins pagination

For the Explore page, use keyset pagination to prevent new Pins shifting already-loaded pages:

1. First request: `pins.php?limit=24`.
2. Save the response's `next_cursor`.
3. Next request: `pins.php?limit=24&before_id=${nextCursor}`.

Append the new `pins` array to the existing grid. This is separate from the personalized Home recommendation feed.

## Pinterest-style masonry presentation

The API returns the image URL, but the varied-height appearance is controlled by React/CSS. Use the image's natural aspect ratio (`width: 100%; height: auto`) with CSS columns or a masonry grid, and set `loading="lazy"`. Do not force every image into the same fixed-height crop if you want the portrait, square, and landscape ratios from your seed data to remain visible.
