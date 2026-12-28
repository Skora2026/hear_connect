# Start here — Hear Connect deployment (aaPanel)

Follow these steps in order. You need: aaPanel, a domain with SSL, Node.js 18 or newer, and
MySQL / MariaDB. The `.env` files are already inside the zip. You only edit them.

## Before you begin
- Unzip `hear-connect-production.zip`. You get a folder named `hear-connect`.
- The database file `hear_connect.sql` is sent separately (not inside the zip).

## Step 1 — Create the database and import the dump
1. In aaPanel, open **Databases** → **Add database**.
2. Database name: `hear_connect`. Create a database user and note the user name and password.
3. Open **phpMyAdmin** for `hear_connect` → **Import** → choose `hear_connect.sql` → **Go**.
4. Do not import `server/schema.sql` on top of the dump. It deletes tables.

## Step 2 — Edit the two `.env` files (only two files to edit)
1. Open the main `.env` file (in the `hear-connect` folder).
   Replace `your-domain.example` with your real website address, for example
   `https://hearconnect.in`. Keep the `https://` and do not add a slash at the end.
2. Open `server/.env`.
   - Replace `your-domain.example` with the same real domain (2 lines: `SITE_URL` and `CLIENT_URL`).
   - Set `DB_USER` and `DB_PASSWORD` to the database user and password from Step 1.
   - Set `ADMIN_LOGIN_EMAIL` (the email you will use to sign in to the admin panel).
   - Set `ADMIN_PASSWORD` (8 or more characters). Do not leave it empty.
   - Email is optional. To send order and enquiry emails, fill `ADMIN_EMAIL`, `MAIL_FROM`,
     `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`. Leave `SMTP_HOST` empty to turn email
     off; enquiries are still saved in the admin panel.

## Step 3 — Build the website files
On your computer, in the `hear-connect` folder (the folder with `package.json`):

```bash
npm ci
npm run build
```

This creates a `dist` folder. `dist` is the ready website.

## Step 4 — Upload to aaPanel
1. In aaPanel, create a **PHP website** for your domain (for example
   `/www/wwwroot/hear-connect`). Enable SSL for it.
2. Upload **all files inside `dist`** to the website root folder. Include the hidden file
   `.htaccess` (in aaPanel's file manager, turn on "Show hidden files").
3. Create a folder for the API, for example `/www/wwwroot/hear-connect-api`.
   Upload the **contents of the `hear-connect/server` folder** into it (so
   `/www/wwwroot/hear-connect-api/index.js` and `/www/wwwroot/hear-connect-api/.env` exist).

## Step 5 — Start the API in aaPanel
1. In aaPanel, open **Website** → **Node project** → **Add Node project**.
2. Project folder: `/www/wwwroot/hear-connect-api`
3. Start command: `npm start` (or `node index.js`)
4. Port: `5050` (must match `API_PORT` in `server/.env`)
5. Node version: 18 or newer. Save and start the project.
6. Check that the API runs: open `http://127.0.0.1:5050/api/health` on the server, or open
   `https://your-domain.example/api/health` after Step 7. It must show `{"ok":true,"db":"connected"}`.

## Step 6 — Create the admin login
In the aaPanel terminal, run:

```bash
cd /www/wwwroot/hear-connect-api
node scripts/createAdmin.js
```

It reads `ADMIN_LOGIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`. If you change either value
later, run the same command again to reset the password.
Admin panel: `https://your-domain.example/admin/login`

## Step 7 — Connect the website to the API (nginx)
1. In aaPanel, open the PHP website → **Settings** → **Config file** (or **URL rewrite**).
2. Copy the `server { ... }` block from `deploy/nginx.conf.example` (inside the zip).
   Change `server_name`, `root`, and the port (`5050`) if you used a different port.
   Keep the SSL lines that aaPanel already added.
3. Save and reload nginx.
4. Test:
   - `https://your-domain.example` — website opens.
   - `https://your-domain.example/products` — page opens (SPA fallback works).
   - `https://your-domain.example/api/health` — shows `{"ok":true,"db":"connected"}`.
   - `https://your-domain.example/admin/login` — sign in works.

## Step 8 — Permissions and weekly cleanup
1. In aaPanel → Files, make sure these two folders are writable by the Node project:
   `/www/wwwroot/hear-connect-api/uploads` and `/www/wwwroot/hear-connect-api/proofs`.
2. Add a weekly cron job in aaPanel:

```bash
cd /www/wwwroot/hear-connect-api && npm run cleanup:uploads
```

## Step 9 — After launch
Sign in to the admin panel and check:
1. **Settings**: phone, email, address, opening hours, UPI ID and the payment QR image.
2. **Settings → Send test email**: confirms email works (needs SMTP values in `server/.env`).
3. **Products**: set the real price and stock for each product, or hide products you do not sell.
4. **Orders** and **Enquiries**: new orders and website messages appear here.

## If something fails
- API does not start: open the Node project log in aaPanel. A missing value in `server/.env`
  is named in the error message. Fix it and restart the Node project.
- Website shows 404 on page refresh: check that `deploy/nginx.conf.example` was pasted correctly
  (the `try_files` line is needed).
- Images or API do not load: make sure `/api/` and `/uploads/` are proxied to `127.0.0.1:5050`.
- After changing the domain in `.env`, run `npm run build` again and re-upload `dist`.

Full details: `README.md` section 6.
