import fs from "node:fs/promises";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_PATTERN = /^[0-9+\-() ]{6,20}$/;

export function isValidPhone(value) {
  const text = String(value || "").trim();
  return PHONE_PATTERN.test(text) && text.replace(/\D/g, "").length >= 6;
}

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function readId(value, label = "id") {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(400, `Invalid ${label}`);
  }
  return id;
}

export async function cleanupFiles(files) {
  const list = Array.isArray(files) ? files : files ? [files] : [];
  await Promise.all(
    list
      .filter((file) => file?.path)
      .map((file) => fs.unlink(file.path).catch(() => {}))
  );
}

/** Lowercase, hyphenated slug with normalized alphanumerics. */
export function slugify(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 190);
}

/** Ensure a slug is unique in a table, appending -2, -3, … when needed. */
export async function uniqueSlug(pool, table, base, ignoreId = null) {
  const root = slugify(base) || "entry";
  let candidate = root;
  let suffix = 2;

  // Tables and columns are internal constants passed by controllers, never user input.
  while (true) {
    const params = [candidate];
    let sql = `SELECT id FROM ${table} WHERE slug = ?`;
    if (ignoreId) {
      sql += " AND id <> ?";
      params.push(ignoreId);
    }
    sql += " LIMIT 1";
    const [rows] = await pool.query(sql, params);
    if (!rows.length) return candidate;
    candidate = `${root.slice(0, 180)}-${suffix++}`;
  }
}
