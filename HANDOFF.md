# Handoff — Hear Connect Speech & Hearing Clinic

Status: **all code work in the approved audit plan is complete** (stages 1–3 and 5, plus the
code-side half of stage 4/6). What remains is client-supplied content and the actual hosting
step — see *Still needed* at the end.

## What this project is

Full-stack clinic site: public marketing pages + a small shop (guest checkout, manual UPI payment
verified by the clinic) + an admin panel with a dashboard. No payment gateway, no customer
accounts. Visual direction follows a clean clinic/commerce feel (cool neutrals, brand blue,
warm amber accents, Instrument Sans + DM Mono).

## Stack

- Frontend at the **project root**: React 18 + Vite 6 + React Router 6 + `lucide-react`, plain CSS.
- `server/`: Node ESM + Express 4, `mysql2/promise`, `jsonwebtoken`, `bcrypt`, `multer 2`, `cors`,
  `nodemailer`, `dotenv`.
- MySQL/MariaDB. `server/schema.sql` creates 7 tables and seeds demo data.

```
root: index.html, vite.config.js, package.json, dist/
src/{pages,components,components/ui removed,admin,context,lib removed,styles,api.js,site.css}
server/{routes,controllers,middleware,scripts,uploads,db.js,app.js,index.js,seo.js,schema.sql}
```

`src/site.css` is now a thin file that imports the storefront partials in render order from
`src/styles/storefront/` (`shell`, `home`, `shop`, `product`, `cart-checkout`, `clinic`,
`responsive`). Keep that order; the cascade depends on it. Colour values live only in
`src/styles/theme.css`.

## Run it

```bash
mysql -u root -p < server/schema.sql
cd server && cp .env.example .env && npm install && npm run dev   # API on 5050
npm install && npm run dev                                        # Vite on 5173
npm run build                                                     # dist/
node server/index.js                                              # one-process site + API
```

Admin: `admin@hearconnect.in` / `admin123` until changed in **Account**.

## Conventions and gotchas

- **API_PORT, not PORT.** Tooling injects `PORT`; `server/index.js` reads `API_PORT` and `HOST`.
- **Same-origin API by default.** `src/api.js` uses `/api` and relative media URLs; `vite.config.js`
  proxies both to 5050 in dev. `VITE_API_URL`/`VITE_MEDIA_URL` are optional split-host overrides.
- **Express serves `dist`** with a `.html` fallback that replaces `__SITE_ORIGIN__` with
  `SITE_URL` (or the request origin). `index.html` therefore only contains placeholders.
- **`/robots.txt` and `/sitemap.xml` are generated** in `server/seo.js` from `SITE_URL` and the
  active product list. They must stay above the static/fallback middleware.
- **Order celebration is a route:** checkout stores the placed order in `sessionStorage`
  (`hc_last_order`) and navigates to `/order/:orderNo`. That page falls back to a
  order-number + phone lookup (`POST /api/orders/lookup`, rate limited, 10 digits compared) so a
  refresh or a later visit still works.
- **Stock is only credited on the one-way move to cancelled** (reject or cancel), guarded by the
  same transaction that locks the order row.
- **Uploads**: multer disk storage, JPG/PNG/WebP/GIF only, 5 MB, 6 files. Paths stored as
  `/uploads/<file>`. Replaced/deleted product and service images unlink the old files.
  `npm run cleanup:uploads` (server) removes unreferenced files older than 24h; `--dry-run` lists.
- **Email**: `server/mailer.js` has received / confirmed / rejected / shipped / delivered /
  contact templates. Sends happen after the DB commit inside try/catch, so mail failure never
  fails the request. `orders.email_status` covers the create-time sends only.
- **Validation**: inline in controllers, `httpError(status, msg)`, central handler maps multer
  codes and bad JSON. All SQL is parameterized.
- **Admin auth**: bcrypt + JWT in `localStorage` (`hc_admin_token`, `hc_admin`), revalidated via
  `/admin/me`. `PUT /api/admin/password` changes it and requires the current password.
- **Dashboard** data comes from `GET /api/admin/dashboard?range=7|30|90`: KPIs, a daily series
  (gap-filled in the controller), status and payment splits, and top products by revenue. Charts
  are inline SVG with text/table summaries — no chart library.
- Fresh installs need no migrations; existing databases only need the ALTERs previously listed
  in this file (payment_method, email_status, rejection_reason, confirmed_at, is_seen).
- MySQL is not installed as a service on this machine; tests mock the pool and need no database.

## API

Public: `GET /api/products`, `GET /api/products/:slug`, `GET /api/services`, `GET /api/settings`,
`GET /api/health`, `POST /api/contact` (rate limited 5/15min, 503 without SMTP),
`POST /api/orders` (multipart, proof required, rate limited 12/15min),
`POST /api/orders/lookup` (order number + phone, rate limited 10/15min).

Admin (Bearer JWT): login, me, change password, products CRUD with multi-image upload, services
CRUD, settings + QR upload, orders list (filters, search, pagination, `X-Total-Count`), stats,
detail (marks seen), `PATCH /orders/:id` with confirm/reject/shipped/delivered/cancelled,
dashboard aggregates.

## Tests and checks

- `cd server && npm test` — API suite against an in-memory pool mock (no DB). Currently covers
  auth failures, public catalogue/settings, order creation and stock, the full fulfilment flow,
  single stock restore, order lookup, settings QR upload cleanup, dashboard aggregates and
  validation cleanup.
- `npm run build` from the root.
- Visual checks were done in the local browser at 390/768/1024/1440 after the CSS split.

## Still needed (client)

Real contact details, UPI ID + QR, SMTP credentials, domain/`SITE_URL`, 12–20 products with real
photos, approved legal/returns copy, and the production host itself (README §6). The invented
testimonials and team members were removed rather than shipped; re-add those sections when real
quotes and portraits exist.
