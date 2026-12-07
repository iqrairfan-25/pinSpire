# PINSPIRE — Personalized Discovery & Recommendation Platform

React + Vite frontend for the Pinterest-inspired DBMS Lab Final Project, built to connect to the PHP + MySQL backend at `http://localhost/pinterest-backend/api`.

## Prerequisites

- **Node.js** 18+ and **npm** 9+
- **PHP + MySQL Backend** running locally (e.g., XAMPP / WAMP / Laragon / MAMP) at `http://localhost/pinterest-backend/api` with CORS configured to allow `http://localhost:5173` and `Access-Control-Allow-Credentials: true`.

## Setup & Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. (Optional) If your existing project already provides `src/lib/api.js` with custom PHP route filenames, keep your existing `src/lib/api.js` or update the endpoint paths inside `src/lib/api.js` only. All components consume `src/lib/api.js` as the single API layer.

3. Start the development server:
   ```bash
   npm run dev
   ```
   The app opens at `http://localhost:5173`.

4. Build for production:
   ```bash
   npm run build
   ```
