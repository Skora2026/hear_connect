import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import pool from "./db.js";
import asyncHandler from "./middleware/asyncHandler.js";
import { robots, sitemap, siteOrigin } from "./seo.js";
import productRoutes from "./routes/products.js";
import serviceRoutes from "./routes/services.js";
import settingsRoutes from "./routes/settings.js";
import adminRoutes from "./routes/admin.js";
import orderRoutes from "./routes/orders.js";
import contactRoutes from "./routes/contact.js";

const app = express();
// Enable behind a reverse proxy (e.g. TRUST_PROXY=1) so req.ip reflects the client IP.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set("trust proxy", Number.isFinite(hops) ? hops : process.env.TRUST_PROXY);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultOrigins = "http://localhost:5173,http://127.0.0.1:5173";

const allowedOrigins = (process.env.CLIENT_URL || defaultOrigins)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Baseline hardening for the API, uploads and the built storefront. HSTS is only sent over
// HTTPS, so plain-HTTP local checks keep working.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (req.secure) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.use(cors({ origin: allowedOrigins, exposedHeaders: ["X-Total-Count"] }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, db: "connected" });
  } catch (error) {
    res.status(503).json({ ok: false, db: "unavailable", code: error.code || "DB_ERROR" });
  }
});

// Generated rather than static so the URLs follow SITE_URL and the live catalogue.
app.get("/robots.txt", robots);
app.get("/sitemap.xml", asyncHandler(sitemap));

app.use("/api/products", productRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Serve the built storefront when `npm run build` has produced ./dist, so a single process can
// host the whole site. index.html carries __SITE_ORIGIN__ placeholders so crawlers get absolute
// canonical/og:image URLs; the fallback fills them in per request.
const distDir = path.join(__dirname, "..", "dist");
const indexPath = path.join(distDir, "index.html");
const indexHtml = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : null;

if (indexHtml) {
  app.use(express.static(distDir, { index: false }));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
    res.type("html").send(indexHtml.replaceAll("__SITE_ORIGIN__", siteOrigin(req)));
  });
}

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
