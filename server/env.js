import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Resolve server/.env next to this module so the server works whatever directory it starts in.
// Existing process environment variables win: dotenv never overrides them.
const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, ".env") });

const REQUIRED = [
  "API_PORT",
  "HOST",
  "CLIENT_URL",
  "SITE_URL",
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_NAME",
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "UPLOAD_MAX_AGE_HOURS",
];

// Keys that must exist in .env but may be an empty string.
const DEFINED = ["DB_PASSWORD"];

/**
 * Fail fast with one clear message when server/.env is incomplete.
 * Called by index.js before the app or database pool is created.
 */
export function assertEnv() {
  const missing = REQUIRED.filter((key) => !String(process.env[key] ?? "").trim());
  const undefinedKeys = DEFINED.filter((key) => process.env[key] === undefined);
  const problems = [];

  if (missing.length) problems.push(`missing or empty: ${missing.join(", ")}`);
  if (undefinedKeys.length) problems.push(`not defined: ${undefinedKeys.join(", ")}`);

  for (const key of ["API_PORT", "DB_PORT", "UPLOAD_MAX_AGE_HOURS"]) {
    const value = String(process.env[key] ?? "").trim();
    if (value && !/^\d+$/.test(value)) problems.push(`${key} must be a whole number`);
  }

  if (!/^https?:\/\/[^/]+$/i.test(String(process.env.SITE_URL || "").trim().replace(/\/+$/, ""))) {
    problems.push("SITE_URL must look like https://your-domain.example (no trailing slash)");
  }

  if (problems.length) {
    throw new Error(
      `Invalid server/.env configuration — ${problems.join("; ")}. ` +
        "Update server/.env (see server/.env.example) and restart the server."
    );
  }

  const smtpMissing = ["SMTP_PORT", "MAIL_FROM", "ADMIN_EMAIL"].filter(
    (key) => !String(process.env[key] ?? "").trim()
  );
  if (!String(process.env.SMTP_HOST || "").trim()) {
    console.warn("[env] SMTP_HOST is empty — order and contact emails are disabled.");
  } else if (smtpMissing.length) {
    console.warn(`[env] SMTP is partly configured — missing: ${smtpMissing.join(", ")}. Emails are disabled.`);
  }
}
