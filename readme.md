# PINSPIRE — Personalized Discovery & Recommendation Platform

**DBMS Lab Mid-Term Project — Hyderabad Institute for Technology and Management Sciences (HITMS)**

- **Presented By:** Iqraa Irfan (`25BSCS001`), Mutaiba Fasial (`25BSCS019`)
- **Instructor:** M.Sharqiue
- **Tech Stack:** React 18 (Vite), React Router v6, CSS3, Lucide React, PHP 8 (PDO), MySQL (`PinterestFeedDB`)

---

## Overview

PINSPIRE is a full-stack visual discovery and moodboard curation platform inspired by Pinterest. It demonstrates relational database design, ACID transactions, prepared SQL statements, weighted feed ranking, and real-time Pixabay-to-MySQL media ingestion.

### Key Features
- **Picture-First Masonry Feed (`Home`, `Explore`)**: Responsive multi-column masonry layout preserving natural portrait, square, and landscape image ratios with hover-only controls and a `PinDetailModal` lightbox.
- **Weighted Recommendation Engine (`api/generate-feed.php`)**: Ranks up to 60 active Pins using 90-day interaction affinity (`save` +8, `like` +6, `share` +4, `click` +3, `view` +1), recency multipliers, 24-hour impression repeat control, and category diversity.
- **Live Discovery & Self-Healing Cache (`api/discover.php`, `api/search.php`, `api/image.php`)**: Searches across Title, Description, and Category names, auto-ingests Pixabay images into MySQL when local matches are sparse, and caches images locally in `uploads/pins/`.
- **Boards & Studio Analytics (`Boards`, `BoardDetail`, `Dashboard`)**: Create public/private moodboards, save/remove Pins transactionally, and inspect live MySQL counts and top 5 categories.
- **Session & Security**: `password_hash()` / `password_verify()`, PDO prepared statements, CORS allowlisting, `HttpOnly` / `SameSite=Lax` cookies, and a 30-minute inactivity timeout.

---

## Project Structure

```text
pinspire-dbms-project/
├── frontend/               # React + Vite SPA
│   ├── src/
│   │   ├── components/     # Sidebar, Topbar, MasonryGrid, PinCard, PinDetailModal, SavePinModal
│   │   ├── pages/          # Home, Explore, Search, Boards, BoardDetail, CreatePin, Dashboard, Profile, Login, Register
│   │   ├── lib/            # api.js (centralized Fetch client), normalize.js
│   │   └── styles/         # global.css, layout.css, components.css
│   └── package.json
├── backend/                # PHP 8 REST API
│   ├── api/                # bootstrap.php, login.php, register.php, pins.php, feed.php, generate-feed.php, discover.php, search.php, boards.php, board-pins.php, dashboard.php, image.php, live-updates.php
│   ├── config/             # database.php, pixabay.php
│   └── uploads/pins/       # Locally cached pin images
└── database/
    └── pinterestfeeddb.sql # Full MySQL schema & sample data (12 tables)
```

---

## Database Schema (`PinterestFeedDB`)

12 relational tables with foreign keys (`ON DELETE CASCADE`) and composite indexes:
- `Users`, `Categories`, `Pins`, `PinCategories`
- `Boards`, `BoardPins`
- `UserInteractions`, `SearchHistory`
- `Recommendations`, `RecommendationItems`
- `PinEmbeddings`, `UserEmbeddings` *(reserved for future vector similarity)*

---

## Local Setup Instructions

### 1. Database (MySQL / phpMyAdmin)
1. Start **Apache** and **MySQL** in XAMPP.
2. Open `http://localhost/phpmyadmin` and create a database named `PinterestFeedDB`.
3. Import `database/pinterestfeeddb.sql`.

### 2. Backend (PHP)
1. Copy the `backend/` folder to `C:\xampp\htdocs\pinterest-backend`.
2. Verify `config/database.php` matches your local MySQL credentials (`root` / `""` by default in XAMPP).
3. *(Optional)* Add your free Pixabay API key in `config/pixabay.php`.

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
