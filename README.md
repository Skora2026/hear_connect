# Hear Connect Speech & Hearing Clinic

A full-stack clinic site: public marketing pages, a small shop with guest checkout, manual UPI
payment verified by the clinic, and an admin panel. No payment gateway and no customer accounts.

- **Frontend:** React 18 + Vite 6 + React Router 6 + `lucide-react`, plain CSS.
- **Backend:** Node (ESM) + Express 4, `mysql2`, `jsonwebtoken`, `bcrypt`, `multer`, `nodemailer`.
- **Database:** MySQL / MariaDB. Schema and seed: `server/schema.sql`.

```
index.html, vite.config.js, package.json      storefront (builds to ./dist)
public/                                       favicon, logo, OG image
src/
  pages/            storefront routes (home, shop, product, cart, checkout, order, clinic, legal)
  components/       shell: navbar, footer, cart drawer, product card, product art
  admin/            admin panel (lazy loaded) + admin.css
  context/          site settings, cart, admin auth
  styles/           theme tokens + storefront CSS partials (imported by src/site.css)
server/
  routes/ controllers/ middleware/            API
  seo.js                                      robots.txt + sitemap.xml
  scripts/cleanupUploads.js                   orphaned-upload cleanup
  uploads/                                    product/service/QR/proof images (disk)
```

`npm run build` emits `dist/` at the project root. Express serves that folder when it exists, so
one Node process can host the whole site.

## 1. Database

```bash
mysql -u root -p < server/schema.sql     # creates hear_connect and seeds demo data
```

The seed creates one admin (`admin@hearconnect.in` / `admin123`), 5 demo products, 4 services and
placeholder clinic settings. **Change the password and every placeholder value before going live**
(see *Before launch*).

## 2. Server

```bash
cd server
cp .env.example .env      # set DB_PASSWORD, JWT_SECRET, SMTP_*, ADMIN_EMAIL, MAIL_FROM
npm ci                    # or npm install when adding a dependency
npm run dev               # http://127.0.0.1:5050  (API_PORT, not PORT)
```

- `GET /api/health` returns database status.
- Uploaded images are stored in `server/uploads` and served from `/uploads/...`.
- Without SMTP credentials, order emails are skipped and the contact form returns 503 — the UI
  shows a call/WhatsApp fallback. Everything else works.

## 3. Storefront

```bash
# from the project root
npm ci                    # or npm install when adding a dependency
npm run dev               # http://127.0.0.1:5173
npm run build             # production build -> ./dist
node server/index.js      # serves dist + /api on http://127.0.0.1:5050; reads server/.env
```

The Express process reads `dist/index.html` once at startup, so restart it after every
`npm run build`; otherwise it keeps serving the previous asset hashes.

In development Vite proxies `/api` and `/uploads` to `127.0.0.1:5050` (`vite.config.js`), so the
client never needs a hard-coded API host. In production the same relative URLs are served by
Express. `VITE_API_URL` / `VITE_MEDIA_URL` exist only for a split-host setup.

Vite is bound to `127.0.0.1`; use `--host 0.0.0.0` locally only if you need a device on the LAN.

## 4. Tests

```bash
cd server && npm test     # API tests with an in-memory database mock — no MySQL needed
```

They cover admin auth, product/service/settings routes, order creation and stock, the
confirm → shipped → delivered flow with a single stock restore, the public order lookup,
the admin dashboard aggregates, upload cleanup on validation failure and error statuses.

`npm test` writes temporary files into `server/uploads` and removes them afterwards.

## 5. Admin panel

`/admin` → dashboard. Orders, products, services, settings and account (password) live under the
same shell. Sign in at `/admin/login`.

- Order detail: confirm or reject a UPI payment (the customer is emailed), then mark shipped and
  delivered; cancelling returns the items to stock.
- Settings: clinic contact details, social links and the UPI QR image used at checkout.
- Account: change the admin password. There is a single admin account; create another row in
  `admins` with a bcrypt hash if you need a second person.

## 6. Deploying

Any host that can run Node and MySQL works (VPS, cPanel Node app). Serverless platforms that
cannot keep a disk are a poor fit because uploads live in `server/uploads`.

1. Create the database, import `server/schema.sql`, then change the seeded admin password.
2. Copy the project, run `npm ci` in the root and `npm ci` in `server/`.
3. Build the storefront: `npm run build`.
4. Set `server/.env`:
   ```
   API_PORT=5050
   HOST=127.0.0.1
   TRUST_PROXY=1
   CLIENT_URL=https://your-domain.example
   SITE_URL=https://your-domain.example
   DB_HOST=... DB_USER=... DB_PASSWORD=... DB_NAME=hear_connect
   JWT_SECRET=<long random string>
   SMTP_HOST=... SMTP_PORT=587 SMTP_USER=... SMTP_PASS=...
   ADMIN_EMAIL=... MAIL_FROM="Hear Connect <...>"
   ```
5. Run `node server/index.js` under a process manager (systemd, pm2).
6. Put nginx in front with TLS:

   ```nginx
   server {
     listen 443 ssl;
     server_name your-domain.example;
     client_max_body_size 8m;
     gzip on;
     gzip_min_length 1024;
     gzip_types text/css application/javascript application/json image/svg+xml application/xml text/plain;
     location / {
       proxy_pass http://127.0.0.1:5050;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
     }
   }
   ```

7. Back up the database **and** `server/uploads` (proof screenshots and product images).
8. `GET /robots.txt` and `GET /sitemap.xml` are generated from `SITE_URL` and the live catalogue.
9. Express sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and
   `Permissions-Policy` on every response, plus HSTS when the request arrives over HTTPS.
   Compression is done by the nginx `gzip` block above.

## 7. Before launch (client-supplied)

- Real clinic phone, address, hours, map link, socials and UPI ID; upload the payment QR.
- SMTP credentials so order and contact emails send.
- 12–20 products with 3–5 real photos each; replace the demo catalogue.
- Real patient quotes and team portraits if those sections are wanted back. The invented demo
  testimonials and team members were removed so nothing fabricated ships.
- Approved privacy, terms, shipping/returns copy and the final delivery/returns policy.
- A domain, then set `SITE_URL` and redeploy.

## 8. Notes and limits

- Payments are UPI-only. Nothing is auto-dispatched until the clinic confirms the payment.
- Admin JWT is stored in `localStorage`; there is no CSP yet, so treat admin access as
  single-operator and keep the password strong.
- `npm run cleanup:uploads` (in `server/`) deletes files in `uploads/` that no database row
  references and that are older than `UPLOAD_MAX_AGE_HOURS` (default 24). Add `--dry-run` to
  preview. Run it from cron weekly.
- The repository starts with one initial commit. `dist/`, `.env` files and uploaded images are
  git-ignored; keep them that way and branch per change.
