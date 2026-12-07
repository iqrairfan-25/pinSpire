# PINSPIRE Live Discovery Feed — Backend Upgrade

This version upgrades the existing PHP/MySQL backend without replacing its core tables or login/session system.

## 1. Before replacing files

1. Make a copy of your current `pinterest-backend` folder.
2. Export `PinterestFeedDB` from phpMyAdmin as a `.sql` backup.
3. Confirm Apache and MySQL are running in XAMPP.

## 2. Apply the database migration once

The new backend uses four attribution fields in `Pins` and two indexes. In phpMyAdmin:

1. Select the `PinterestFeedDB` database.
2. Open the SQL tab.
3. Run `database/migrations/001_live_discovery_upgrade.sql` exactly once.

Do not run this migration a second time; the columns and indexes will already exist.

Your existing 12-table design stays in place. This migration only adds:

- `SourceProvider`: `seed`, `user`, or `pixabay`.
- `ExternalID`: provider image ID for duplicate prevention.
- `AttributionName`: photographer/contributor name.
- `AttributionURL`: source page for attribution.

## 3. Replace the backend files

Copy the contents of this upgraded `pinterest-backend` folder into:

`C:\xampp\htdocs\pinterest-backend\`

Allow Windows to replace the updated files. Keep your existing `config/database.php` credentials if they differ from the supplied XAMPP defaults.

## 4. Configure Pixabay

Open `config/pixabay.php` and replace:

`PASTE_YOUR_PIXABAY_API_KEY_HERE`

with your own Pixabay API key. Keep this key in the PHP backend; do not put it in React/Vite source code. The key is required for external discovery. Without it, the seeded and user-created Pins still work, but Pixabay imports return no content.

The current backend endpoints use Pixabay. `config/pexels.php` is not wired into the live discovery endpoint in this upgrade.

## 5. Correct the seed script's database name

Your supplied seed script begins with:

`USE pinterest_db;`

Change that to:

`USE PinterestFeedDB;`

That is the database name configured in `config/database.php`. Run the seed script once, after creating at least one user. Your Pins INSERT statements do not prevent duplicate Pins if the script is run repeatedly. The category insertion and PinCategories links are more repeat-safe, but the 32 Pins themselves are not. Do not re-run the entire seed script after it has succeeded unless you first handle the existing seed records.

## 6. Updated API sequence

All endpoints below are relative to:

`http://localhost/pinterest-backend/api/`

### Generate a personalized recommendation snapshot

`POST generate-feed.php`

Run this after login when the home feed opens, after a manual refresh, and after a meaningful interaction when you want the ordering to adapt.

### Read the recommendation feed

`GET feed.php?page=1&limit=24`

Then request page 2, page 3, etc. The response includes `has_more`, `total`, `recommendation_id`, and `generated_at`.

### Record user behaviour

`POST interactions.php`

JSON examples:

```json
{"pin_id": 12, "interaction_type": "impression"}
{"pin_id": 12, "interaction_type": "view"}
{"pin_id": 12, "interaction_type": "like"}
{"pin_id": 12, "interaction_type": "hide"}
{"pin_id": 12, "interaction_type": "share"}
```

Only send `impression` once a pin has actually appeared in the viewport. Do not record an impression for every item returned by the recommendation API. Saving to a board continues to use `board-pins.php`, which records the `save` interaction.

### Import new external discovery content

`POST discover.php`

Example JSON:

```json
{"query": "minimalist home decor", "page": 1}
```

Or select a category:

```json
{"category_id": 2, "page": 1}
```

Use page 1 for the first import batch, page 2 for the next batch, and so on. Imported images are stored in MySQL once and tagged with their Pixabay provider ID and attribution fields. If the same provider image is imported again, it is skipped.

After a successful import, call `POST generate-feed.php` and then reload `GET feed.php?page=1&limit=24` so the new content can enter the recommendation ranking.

### Check for live updates

`GET live-updates.php?since=YYYY-MM-DD%20HH:MM:SS`

This checks MySQL for Pins created after the supplied timestamp and returns up to 20 new records. The frontend can poll this endpoint every 30–60 seconds and show a “New Pins are available” banner when `new_count` is greater than zero. Do not automatically replace the feed while a user is scrolling; let the user choose to refresh.

### Explore Pins with stable cursor pagination

`GET pins.php?limit=24`

The response contains `next_cursor`. For the next batch use:

`GET pins.php?limit=24&before_id=THE_RETURNED_NEXT_CURSOR`

Cursor pagination avoids items shifting between pages when new Pins are added while someone is browsing. The old `page` parameter is still supported for simple use, but cursor pagination is recommended for infinite scroll.

## 7. Suggested frontend experience

- On the Home feed: call `generate-feed.php`, then fetch the first 24 items from `feed.php`.
- Use an IntersectionObserver to send one `impression` event per Pin when its card becomes visible.
- Send `like`, `hide`, `share`, and `view` events when the matching action occurs.
- After a like/save/hide, call `generate-feed.php` and update the feed. For a smoother experience, debounce rapid actions rather than regenerating after every tiny UI event.
- Use the `RecommendationReason` returned by `feed.php` as a small explanation such as “Based on your recent interest in Home Decor”.
- Use `AttributionName`, `AttributionURL`, and `SourceProvider` to display photo credit for imported images.
- Poll `live-updates.php` every 30–60 seconds. Show a small new-content banner instead of moving the page unexpectedly.
- Use CSS columns or a masonry layout for the Pinterest-style varied-height grid, and lazy-load images.

## 8. What “real-time” means in this student project

This is an event-driven, near-real-time feed: actions are written to MySQL, recommendation ranking can be regenerated from those actions, and the frontend periodically checks for new records. It is not a production streaming platform or a machine-learning model. The ranking is an explainable weighted heuristic suitable for demonstrating DBMS, API integration, and recommendation logic in an academic project.
