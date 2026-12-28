# Hear Connect — project handoff

Site: `http://127.0.0.1:5081` (local API + built storefront). Public routes are in `src/App.jsx`.

## What is here
- Storefront: hearing aids + accessories catalogue, clinic pages, and an audiologist-facing admin.
- Catalogue is seeded from `server/schema.sql` with brand/style/battery/technology levels/hearing
  loss details and product images under `public/media/`.
- There is no demo/sample data in the frontend. Everything comes from the API and database.
- Admin access requires a login created from `server/.env` (`npm run create-admin`). There is no
  seeded default password in the schema.

## Run commands
- `npm ci` (root and `server/`) — first time, then on changes.
- `npm run build` — Vite build; reads the root `.env` (`VITE_API_URL`, `VITE_MEDIA_URL`,
  `VITE_SITE_URL`, `VITE_DEV_API`) and requires the first and third.
- `npm run dev` — storefront dev server; proxies `/api` to `VITE_DEV_API`.
- `node server/index.js` — API (local) using `server/.env`; validates required env keys first.
- `cd server && npm run create-admin` — create/reset the admin login from
  `ADMIN_LOGIN_EMAIL` / `ADMIN_PASSWORD` in `server/.env`.
- `scripts/import-client-media.mjs` (`npm run media:import`) — regen `public/media/` from the
  client pack (needs `sharp`, a devDependency). The raw pack itself is untracked.

## Environment
- All configuration lives in `.env` (root, Vite build-time) and `server/.env` (Node API), both
  gitignored. Templates: `.env.example`, `server/.env.example`. No config defaults in code.
- Clinic contact details and registration numbers are DB data in `site_settings`, edited from
  Admin → Settings (phone, email, address, GSTIN, LLPIN, Udyam, DPIIT, RCI/UPISHA, registered
  office, socials, UPI, QR).

## Database
- Local dev MariaDB on 127.0.0.1:3307, database `hear_connect` (see `server/.env`).
- `mysql -u root -p < server/schema.sql` creates the DB and seeds catalogue, services, posts,
  settings. It does not seed an admin; run `npm run create-admin` in `server/`.
- Product images are committed under `public/media/`. Regenerate with the media script.

## Server
- `node server/index.js` on `API_PORT` (local `.env`: 5081). It serves `dist/` + `/api` in one
  process when `dist/` exists. Express caches `dist/index.html` at startup, so rebuild **and**
  restart after any storefront change.
- Uploads: `server/uploads`; payment proofs: `server/proofs`. Both must be writable.
- No SMTP in local `.env`: order emails are skipped, but website enquiries are still saved
  in the `enquiries` table and shown in Admin → Enquiries.

## Deploy target (aaPanel)
- PHP website serves the built `dist/`; Node project runs the `server/` folder.
- Single-origin: proxy `/api/`, `/uploads/`, `/sitemap.xml`, `/llms.txt` to the Node port and add
  the SPA fallback. Template: `deploy/nginx.conf.example`; Apache fallback: `public/.htaccess`
  (copied into `dist/`).
- Split-origin: point the root `.env` at the API subdomain (`VITE_API_URL`, `VITE_MEDIA_URL`) and
  rebuild. Stages and env values are in `README.md` section 6.

## Known gaps (do not launch these without filling them)
- Email: order status emails need SMTP credentials and a confirmed from address. Enquiries are
  always stored and shown in Admin → Enquiries, even when email fails.
- Client inputs still needed: retail price and stock per model; phone, WhatsApp, hours, Maps pin,
  socials, UPI ID + QR; written trial/returns policy; staff/video consent; clinic photos.

## Things that looked OK in QA
- All routes render, API returns products with spec fields and images, settings with GSTIN,
  media served as WebP, missing media 404, sitemap includes `/hearing-aid-styles`.
- Admin login, dashboard, orders (confirm/reject/ship/deliver/cancel), enquiries inbox
  (list/filter/search/status/delete), CSV export, test-email status, product quick hide/show,
  product/service/post CRUD, settings and password change verified against a copy of the database.
  UI pages were not viewed in a browser after these additions.

## What is not committed
- Working tree is dirty. Do not commit unless asked.
