# Hear Connect Speech & Hearing Clinic

Full-stack clinic site: marketing pages, a small shop with guest checkout, manual UPI payment
verified by the clinic, and an admin panel. No payment gateway and no customer accounts.

- **Frontend:** React 18 + Vite 6 + React Router 6 + `lucide-react`, plain CSS.
- **Backend:** Node (ESM) + Express 4, `mysql2`, `jsonwebtoken`, `bcrypt`, `multer`, `nodemailer`.
- **Database:** MySQL / MariaDB. Schema and seed: `server/schema.sql`.
- **Product images:** committed under `public/media/`. Regenerate them from the client pack with
  `npm run media:import` (needs `sharp`, a devDependency); the raw pack itself is untracked.
- **Logo:** the client's supplied artwork (`public/media/brand/hear-connect-logo.webp`).

There is no demo/fallback catalogue in the frontend. Every product, service, article, clinic
setting and order comes from the API and the database.

## Configuration: `.env` files only

No ports, hosts, database credentials, secrets, URLs or clinic contact details are hardcoded in
the code. Two gitignored `.env` files hold all values; templates are committed.

| File | Used by | Template |
| --- | --- | --- |
| `.env` (project root) | Vite build and dev server | `.env.example` |
| `server/.env` | Node API | `server/.env.example` |

The Vite build fails with a clear message if `VITE_API_URL` or `VITE_SITE_URL` is missing, and
the API refuses to start if a required `server/.env` value is missing.

### Project `.env` (Vite, read at build time — rebuild after edits)

```
# Option A — single origin (Express serves dist/, or the PHP site proxies /api to Node)
VITE_API_URL=/api
VITE_MEDIA_URL=
VITE_SITE_URL=https://your-domain.example

# Option B — split origin (static site on main domain, Node API on a subdomain)
# VITE_API_URL=https://api.your-domain.example/api
# VITE_MEDIA_URL=https://api.your-domain.example
# VITE_SITE_URL=https://your-domain.example

# Development proxy target for `npm run dev`
VITE_DEV_API=http://127.0.0.1:5081
```

`VITE_SITE_URL` is baked into `index.html` (canonical/Open Graph) and into the generated
`robots.txt`, so the static `dist/` works when nginx/Apache serves it without Express.

### `server/.env` (Node API, read at startup)

All keys are listed in `server/.env.example`. Required: `API_PORT`, `HOST`, `CLIENT_URL`,
`SITE_URL`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` (may be blank), `DB_NAME`,
`JWT_SECRET`, `JWT_EXPIRES_IN`, `UPLOAD_MAX_AGE_HOURS`. Optional: `TRUST_PROXY`, `SMTP_HOST`,
`SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ADMIN_EMAIL`, `MAIL_FROM`, `ADMIN_LOGIN_EMAIL`,
`ADMIN_PASSWORD` (last two are only read by `npm run create-admin`).

Clinic contact details and registration numbers (phone, email, address, GSTIN, LLPIN, Udyam,
RCI/UPISHA, etc.) are **not** environment variables: they are stored in the `site_settings` table
and edited on the admin Settings page.

## 1. Database

```bash
mysql -u root -p < server/schema.sql     # creates hear_connect, seeds catalogue, services, posts, settings
```

Updating an existing database: the schema now includes an `enquiries` table for website messages.
If your database was imported before that table existed, run the `CREATE TABLE enquiries` block
from `server/schema.sql` once (do not re-import the whole file, it drops tables).

The schema does not seed an admin login. Create it from `server/.env`:

```bash
cd server
npm run create-admin      # reads ADMIN_LOGIN_EMAIL and ADMIN_PASSWORD from server/.env
```

Running `create-admin` again for the same email resets that admin's password.

## 2. Server (local)

```bash
cd server
cp .env.example .env      # fill in DB_*, JWT_SECRET, SITE_URL, CLIENT_URL, API_PORT, HOST
npm ci
npm run dev               # node --watch index.js; binds HOST:API_PORT from server/.env
```

- The API listens on `API_PORT`, never `PORT`.
- `GET /api/health` returns database status.
- Uploaded images are stored in `server/uploads`, payment proofs in `server/proofs`, and served
  from `/uploads/...`.
- Without SMTP configured, order emails are skipped. Website enquiries (contact form and
  consultation bookings) are still saved and shown in Admin → Enquiries, so nothing is lost.

## 3. Storefront (local)

```bash
# from the project root, with root .env filled in
npm ci
npm run dev               # http://127.0.0.1:5173 (proxies /api to VITE_DEV_API)
npm run build             # production build -> ./dist
node server/index.js      # optional: Express serves dist + /api from one process
```

Express reads `dist/index.html` once at startup, so restart it after every `npm run build`.

## 4. Tests

```bash
cd server && npm test     # API tests with an in-memory database mock — no MySQL needed
```

They cover admin auth, product/service/settings routes, order creation and stock, the
confirm → shipped → delivered flow with a single stock restore, the public order lookup, the
admin dashboard aggregates, upload cleanup on validation failure and error statuses.

## 5. Admin panel

`/admin` → dashboard. Orders, products, services, blog/pages, settings and account live under the
same shell. Sign in at `/admin/login`.

- Order detail: confirm or reject a UPI payment (the customer is emailed), then mark shipped and
  delivered; cancelling returns the items to stock.
- Enquiries: every message from the contact form and consultation bookings, kept even when
  email fails. Filter by New / Contacted / Closed and source, search, open a message, call or
  email the patient, change its status or delete it. New enquiries show a badge in the sidebar.
- Orders: use Export CSV to download the current filtered list (opens in Excel / Google Sheets).
- Products: search and filter by Shown / Hidden / Out of stock, and use Hide or Show to take a
  product off the website (or put it back) without opening the full edit form.
- Settings: clinic contact details, registration numbers, social links and the UPI QR image.
  Use Send test email to check that SMTP works; it reports a clear error if SMTP is not set.
- Account: change the admin password. Add another admin by inserting into `admins` with a bcrypt
  hash, or by running `create-admin` with a different `ADMIN_LOGIN_EMAIL`.
- The admin session is an httpOnly, SameSite=Strict cookie scoped to `/api/admin`.

## 6. Deploying on aaPanel (PHP website + Node project)

Target setup: the built `dist/` is served as an aaPanel **PHP website**, and the API runs as an
aaPanel **Node project**.

1. **Database:** create `hear_connect`, import `server/schema.sql`.
2. **API folder:** upload the `server/` folder (for example to
   `/www/wwwroot/hear-connect-api`), run `npm ci`, copy `.env.example` to `.env` and fill it in:
   ```
   API_PORT=5050
   HOST=127.0.0.1
   TRUST_PROXY=1
   SITE_URL=https://your-domain.example
   CLIENT_URL=https://your-domain.example
   DB_HOST=... DB_PORT=3306 DB_USER=... DB_PASSWORD=... DB_NAME=hear_connect
   JWT_SECRET=<long random string, 32+ characters>
   JWT_EXPIRES_IN=7d
   ADMIN_LOGIN_EMAIL=... ADMIN_PASSWORD=<strong password>
   ADMIN_EMAIL=... MAIL_FROM="Hear Connect <...>"
   SMTP_HOST=... SMTP_PORT=587 SMTP_USER=... SMTP_PASS=...
   UPLOAD_MAX_AGE_HOURS=24
   ```
   Then run `npm run create-admin` and `npm start` once to confirm the log shows
   `Hear Connect API listening on http://127.0.0.1:5050`.
3. **Node project in aaPanel:** add a Node project for the API folder. Use the same port as
   `API_PORT` (5050), start command `npm start` (or `node index.js`), Node 18+. Confirm
   `https://your-domain.example/api/health` (through the proxy) returns `{"ok":true}`.
   Write permission is needed on `server/uploads` and `server/proofs`.
4. **Build the storefront:** on your machine (or on the server) set the root `.env`
   (`VITE_API_URL`, `VITE_MEDIA_URL`, `VITE_SITE_URL`, `VITE_DEV_API`), run `npm run build`, and
   upload the **contents of `dist/`** to the aaPanel PHP website root
   (for example `/www/wwwroot/your-domain.example`). Ensure `dist/.htaccess` is uploaded too.
5. **Proxy API paths from the PHP website to Node** (single-origin option): in the PHP website
   config, proxy `/api/`, `/uploads/`, `/sitemap.xml` and `/llms.txt` to
   `http://127.0.0.1:5050` and add the SPA fallback `try_files $uri $uri/ /index.html;`.
   A ready template is in `deploy/nginx.conf.example`; `public/.htaccess` handles the SPA
   fallback for Apache. If you prefer a separate API subdomain instead, set the root `.env` to
   `VITE_API_URL=https://api.your-domain.example/api`, `VITE_MEDIA_URL=https://api.your-domain.example`
   and rebuild; set `CLIENT_URL=https://your-domain.example` in `server/.env`.
6. **TLS:** enable SSL on the website and make sure the proxy sends `X-Forwarded-Proto`.
   Keep `TRUST_PROXY=1` in `server/.env` so rate limits use the real client IP.
7. **Backups:** back up the database and `server/uploads` (order proofs, product images,
   article images).
8. **Housekeeping:** add a weekly cron for `cd /www/wwwroot/hear-connect-api && npm run cleanup:uploads`.

Routing summary: static assets, product media and `robots.txt` come from the PHP website;
`/api/...`, `/uploads/...`, `/sitemap.xml` and `/llms.txt` come from the Node project.

## 7. Before launch (client-supplied)

- Real clinic phone, address, hours, map link, socials and UPI ID; upload the payment QR.
- SMTP credentials so order and contact emails send.
- Confirmed retail price and stock per model, and which models are actually stocked. Everything
  stays price-on-request until then.
- Written trial and returns policy.
- Delivery radius, and whether the registered office is also the clinic address.
- Official Phonak and Unitron logos plus dealer authorisation in writing.
- Clinic/interior photos, plus names, roles and consent for the staff photo and intro video.

## 8. Notes and limits

- Payments are UPI-only. Nothing is auto-dispatched until the clinic confirms the payment.
- Admin access is a single account with an httpOnly cookie; keep `JWT_SECRET` and the admin
  password strong.
- `npm run cleanup:uploads` (in `server/`) deletes files in `uploads/` and `proofs/` that no
  database row references and that are older than `UPLOAD_MAX_AGE_HOURS`.
- The repository starts with one initial commit. `dist/`, `.env` files and uploaded images are
  git-ignored; keep them that way and branch per change.
