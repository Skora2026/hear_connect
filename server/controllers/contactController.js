import { createHmac } from "node:crypto";
import pool from "../db.js";
import { mailerConfigured, sendContactMessage } from "../mailer.js";
import { EMAIL_PATTERN, PHONE_PATTERN, httpError } from "../utils.js";

const ALLOWED_SOURCES = new Set(["contact", "consultation"]);

function hashContactRef(phone, email) {
  return createHmac("sha256", String(process.env.JWT_SECRET))
    .update(`${phone}|${email}`)
    .digest("hex");
}

export async function createContactMessage(req, res) {
  const name = String(req.body?.name || "").trim();
  if (name.length < 2 || name.length > 120) {
    throw httpError(400, "Please tell us your name (2–120 characters)");
  }

  const phone = String(req.body?.phone || "").trim();
  if (!PHONE_PATTERN.test(phone)) {
    throw httpError(400, "Enter a phone number we can call you on");
  }

  const email = String(req.body?.email || "").trim().toLowerCase();
  if (email && (email.length > 190 || !EMAIL_PATTERN.test(email))) {
    throw httpError(400, "That email address does not look right");
  }

  const message = String(req.body?.message || "").trim();
  if (message.length < 10 || message.length > 5000) {
    throw httpError(400, "A sentence or two helps us route your message");
  }

  const consent = req.body?.consent === true || req.body?.consent === "true";
  if (!consent) {
    throw httpError(400, "Please confirm the Privacy Notice consent before sending");
  }

  const isMinor = req.body?.is_minor === true || req.body?.is_minor === "true";
  const guardianConfirmed =
    req.body?.guardian_consent === true || req.body?.guardian_consent === "true";
  if (isMinor && !guardianConfirmed) {
    throw httpError(400, "Parent or legal guardian consent is required for patients under 18");
  }

  const source = ALLOWED_SOURCES.has(req.body?.source) ? req.body.source : "contact";
  const consentVersion = String(req.body?.consent_version || "2026-12").trim().slice(0, 32) || "2026-12";
  const consentAt = new Date().toISOString();

  await pool
    .query(
      `INSERT INTO consent_logs (source, contact_hash, consent_version, guardian_confirmed)
       VALUES (?, ?, ?, ?)`,
      [source, hashContactRef(phone, email), consentVersion, guardianConfirmed ? 1 : 0]
    )
    .catch((err) => console.error("[contact] Could not log consent:", err.message));

  // Store every message first, so the clinic sees it in Admin -> Enquiries even when email fails.
  const [inserted] = await pool.query(
    `INSERT INTO enquiries
       (source, name, phone, email, message, is_minor, guardian_confirmed, status, email_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new', 'pending')`,
    [source, name, phone, email || null, message, isMinor ? 1 : 0, guardianConfirmed ? 1 : 0]
  );

  const metaLines = [
    message,
    "",
    `DPDP Consent: Confirmed (${consentVersion}) at ${consentAt}`,
    isMinor ? "Minor (<18) booking: Parent/legal guardian consent confirmed" : null,
  ]
    .filter((line) => line !== null)
    .join("\n");

  let sent = false;
  if (mailerConfigured) {
    try {
      sent = await sendContactMessage({ name, phone, email, message: metaLines });
    } catch (error) {
      console.error("[contact] Message email failed:", error.message);
    }
  }

  await pool
    .query("UPDATE enquiries SET email_status = ? WHERE id = ?", [sent ? "sent" : "failed", inserted.insertId])
    .catch((error) => console.error("[contact] Could not store email status:", error.message));

  res.status(201).json({ ok: true, consent_at: consentAt, email_sent: sent });
}
