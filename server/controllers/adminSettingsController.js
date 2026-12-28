import fs from "node:fs/promises";
import path from "node:path";
import pool from "../db.js";
import { UPLOAD_DIR } from "../middleware/upload.js";
import { EMAIL_PATTERN, cleanupFiles, httpError, isValidPhone } from "../utils.js";
import { sendTestEmail as sendTestMail } from "../mailer.js";

/** Send a test email to ADMIN_EMAIL so the clinic can confirm SMTP works. */
export async function sendTestEmail(req, res) {
  const result = await sendTestMail();
  if (!result.ok) {
    return res.status(502).json({ error: result.error });
  }
  res.json({ ok: true, to: result.to });
}

const TEXT_KEYS = new Set([
  "legal_name",
  "llpin",
  "incorporated_on",
  "dpiit_no",
  "dpiit_registered_on",
  "gst_registered_on",
  "registered_address",
  "gstin",
  "udyam_no",
  "contact_name",
  "contact_title",
  "rci_reg_no",
  "upisha_reg_no",
  "phone",
  "email",
  "address",
  "hours",
  "map_link",
  "facebook",
  "instagram",
  "whatsapp",
  "upi_id",
]);

const URL_KEYS = new Set(["map_link", "facebook", "instagram"]);

function validateValue(key, value) {
  const text = String(value ?? "").trim().slice(0, 2000);

  if (key === "email" && text && !EMAIL_PATTERN.test(text)) {
    throw httpError(400, "Enter a valid clinic email address");
  }
  if (key === "upi_id" && text && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(text)) {
    throw httpError(400, "Enter a valid UPI ID, for example clinic@upi");
  }
  if (URL_KEYS.has(key) && text && !/^https?:\/\/\S+$/.test(text)) {
    throw httpError(400, `Enter a full link starting with http:// or https:// for ${key.replace("_", " ")}`);
  }
  if ((key === "phone" || key === "whatsapp") && text && !isValidPhone(text)) {
    throw httpError(400, "Enter a valid phone number (at least 6 digits)");
  }

  return text;
}

export async function updateSettings(req, res) {
  try {
    const entries = [];

    for (const [key, value] of Object.entries(req.body || {})) {
      if (!TEXT_KEYS.has(key)) continue;
      entries.push([key, validateValue(key, value)]);
    }

    if (req.file) {
      entries.push(["payment_qr_image", `/uploads/${req.file.filename}`]);
    }

    if (!entries.length) {
      throw httpError(400, "Nothing to update");
    }

    const [[previous]] = await pool.query(
      "SELECT `value` FROM site_settings WHERE `key` = 'payment_qr_image' LIMIT 1"
    );

    const placeholders = entries.map(() => "(?, ?)").join(", ");
    await pool.query(
      `INSERT INTO site_settings (\`key\`, \`value\`) VALUES ${placeholders}
       ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`)`,
      entries.flat()
    );

    if (req.file && previous?.value?.startsWith("/uploads/")) {
      await fs.unlink(path.join(UPLOAD_DIR, path.basename(previous.value))).catch(() => {});
    }

    const [rows] = await pool.query("SELECT `key`, `value` FROM site_settings");
    const settings = {};
    for (const row of rows) settings[row.key] = row.value ?? "";

    res.json(settings);
  } catch (error) {
    await cleanupFiles(req.file);
    throw error;
  }
}
