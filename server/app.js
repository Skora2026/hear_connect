import "./env.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import pool from "./db.js";
import asyncHandler from "./middleware/asyncHandler.js";
import { llms, robots, sitemap, siteOrigin } from "./seo.js";
import productRoutes from "./routes/products.js";
import serviceRoutes from "./routes/services.js";
import postRoutes from "./routes/posts.js";
import settingsRoutes from "./routes/settings.js";
import adminRoutes from "./routes/admin.js";
import orderRoutes from "./routes/orders.js";
import contactRoutes from "./routes/contact.js";

const app = express();
app.disable("x-powered-by");

// Enable behind a reverse proxy (e.g. TRUST_PROXY=1) so req.ip reflects the client IP.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set("trust proxy", Number.isFinite(hops) ? hops : process.env.TRUST_PROXY);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Allowed browser origins come only from CLIENT_URL in server/.env (comma-separated).
const allowedOrigins = String(process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' https: data: blob:",
  "media-src 'self'",
  "connect-src 'self'",
  "frame-src https://www.google.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

// Baseline hardening for the API, uploads and the built storefront. Nginx owns HSTS when
// terminating TLS (see deploy/nginx.conf.example), avoiding duplicate HSTS headers.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Content-Security-Policy", CSP_DIRECTIVES);
  next();
});

// Reject dotfiles (/.env, /.git/...) except /.well-known/ before static/SPA handling so secrets
// or repository metadata never receive a 200 HTML shell.
app.use((req, res, next) => {
  if (/^\/\.(?!well-known(?:\/|$))/i.test(req.path)) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    return res.status(404).type("text/plain; charset=utf-8").send("Not found");
  }
  return next();
});

app.use(cors({ origin: allowedOrigins, credentials: true, exposedHeaders: ["X-Total-Count"] }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      res.setHeader("Cache-Control", "private, max-age=3600");
    },
  })
);
app.use("/uploads", (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.status(404).type("text/plain; charset=utf-8").send("Not found");
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, db: "connected" });
  } catch (error) {
    res.status(503).json({ ok: false, db: "unavailable", code: error.code || "DB_ERROR" });
  }
});

// Generated rather than static so URLs follow SITE_URL and live catalogue/services.
app.get("/robots.txt", robots);
app.get("/sitemap.xml", asyncHandler(sitemap));
app.get("/llms.txt", asyncHandler(llms));

app.use("/api", (req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  next();
});

app.use("/api/admin", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use("/api/orders", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

app.use("/api/products", productRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found" });
});

const PUBLIC_SPA_EXACT = new Set([
  "/",
  "/about",
  "/gallery",
  "/services",
  "/blogs",
  "/hearing-aid-styles",
  "/products",
  "/contact",
  "/privacy",
  "/terms",
  "/shipping-returns",
  "/refund-policy",
  "/cancellation-refund",
  "/faq",
]);
const NOINDEX_SPA_EXACT = new Set(["/cart", "/checkout"]);
const FILE_EXTENSION_PATH = /\.[a-z0-9]{1,16}$/i;

function classifySpaRoute(pathname) {
  if (PUBLIC_SPA_EXACT.has(pathname) || /^\/(?:products|services|blogs)\/[^/]+$/.test(pathname)) {
    return { matched: true, noindex: false };
  }
  if (
    NOINDEX_SPA_EXACT.has(pathname) ||
    /^\/order\/[^/]+$/.test(pathname) ||
    pathname === "/admin" ||
    /^\/admin\/.+$/.test(pathname)
  ) {
    return { matched: true, noindex: true };
  }
  return { matched: false, noindex: true };
}

const DETAIL_TABLES = {
  products: "products WHERE slug = ? AND is_active = 1",
  services: "services WHERE slug = ? AND is_active = 1",
  blogs: "posts WHERE slug = ? AND is_published = 1 AND content_type = 'blog'",
};

function renderHtml(template, req, { noindex }) {
  const origin = siteOrigin(req);
  const pagePath = req.path === "/" ? "/" : req.path;
  // Match exact quoted origin root so __SITE_ORIGIN__/og-hero.jpg stays intact.
  let html = template
    .replaceAll('"__SITE_ORIGIN__/"', `"${origin}${pagePath}"`)
    .replaceAll("__SITE_ORIGIN__", origin);

  if (noindex) {
    html = html.replace(/<link\s+rel="canonical"[^>]*>\s*/i, "");
    html = html.replace(
      "</head>",
      '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
    );
  }
  return html;
}

// Serve the built storefront when `npm run build` has produced ./dist, so a single process can
// host the whole site.
const distDir = path.join(__dirname, "..", "dist");
const indexPath = path.join(distDir, "index.html");
const indexHtml = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : null;

if (indexHtml) {
  app.use(
    express.static(distDir, {
      index: false,
      dotfiles: "deny",
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else {
          res.setHeader("Cache-Control", "public, max-age=86400");
        }
      },
    })
  );

  // /media, /assets, /uploads, /proofs and /.well-known must 404 cleanly if missing rather than serving the SPA shell.
  app.get(/^\/(?!api\/|uploads\/|proofs\/|media\/|assets\/|\.well-known\/).*/, asyncHandler(async (req, res) => {
    if (req.path.length > 1 && req.path.endsWith("/")) {
      const normalized = req.path.replace(/\/+$/, "") || "/";
      const qsIndex = req.originalUrl.indexOf("?");
      const query = qsIndex >= 0 ? req.originalUrl.slice(qsIndex) : "";
      return res.redirect(301, `${normalized}${query}`);
    }

    if (FILE_EXTENSION_PATH.test(req.path)) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      return res.status(404).type("text/plain; charset=utf-8").send("Not found");
    }

    let { matched, noindex } = classifySpaRoute(req.path);

    // Avoid soft-404 responses on nonexistent product, service, article or page slugs.
    try {
      const detailMatch = req.path.match(/^\/(products|services|blogs)\/([^/]+)$/);
      if (matched && detailMatch) {
        let detailSlug = "";
        try {
          detailSlug = decodeURIComponent(detailMatch[2]);
        } catch {
          detailSlug = "";
        }
        const [rows] = detailSlug
          ? await pool.query(`SELECT 1 FROM ${DETAIL_TABLES[detailMatch[1]]} LIMIT 1`, [detailSlug])
          : [[]];
        if (!rows.length) {
          matched = false;
          noindex = true;
        }
      }

      // Standalone pages live at the site root (for example /our-clinical-team).
      if (!matched) {
        const pageMatch = req.path.match(/^\/([^/]+)$/);
        if (pageMatch) {
          let pageSlug = "";
          try {
            pageSlug = decodeURIComponent(pageMatch[1]);
          } catch {
            pageSlug = "";
          }
          const [rows] = pageSlug
            ? await pool.query(
                "SELECT 1 FROM posts WHERE slug = ? AND is_published = 1 AND content_type = 'page' LIMIT 1",
                [pageSlug]
              )
            : [[]];
          if (rows.length) {
            matched = true;
            noindex = false;
          }
        }
      }
    } catch {
      // Keep serving the SPA shell if DB is temporarily unreachable during restart.
    }

    if (!matched) {
      res.status(404);
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      res.setHeader("Cache-Control", "no-store");
    } else if (noindex) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      res.setHeader("Cache-Control", "no-store");
    } else {
      res.setHeader("Cache-Control", "no-cache");
    }

    return res.type("html").send(renderHtml(indexHtml, req, { noindex }));
  }));
}

app.use((req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.status(404).type("text/plain; charset=utf-8").send("Not found");
});

const UPLOAD_ERRORS = {
  LIMIT_FILE_SIZE: "Each image must be 5 MB or smaller",
  LIMIT_FILE_COUNT: "You can upload up to 6 images at a time",
  LIMIT_UNEXPECTED_FILE: "Unexpected file field in the upload",
};

app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  if (UPLOAD_ERRORS[error.code]) {
    return res.status(400).json({ error: UPLOAD_ERRORS[error.code] });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: error.message || "Server error" });
});

export default app;
