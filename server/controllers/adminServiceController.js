import fs from "node:fs/promises";
import path from "node:path";
import pool from "../db.js";
import { UPLOAD_DIR } from "../middleware/upload.js";
import { cleanupFiles, httpError, readId, slugify, uniqueSlug } from "../utils.js";

const COLUMNS =
  "id, title, slug, category, summary, description, highlights, price_note, image, image_alt, sort_order, is_active, created_at";

const CATEGORIES = new Set(["Speech Therapy", "Audiology"]);

function readInput(body) {
  const title = String(body.title || "").trim();
  if (title.length < 2 || title.length > 190) {
    throw httpError(400, "Service title must be between 2 and 190 characters");
  }

  const category = CATEGORIES.has(String(body.category || "").trim())
    ? String(body.category).trim()
    : "Audiology";

  const sortOrder = Number.parseInt(body.sort_order ?? "0", 10);

  return {
    title,
    category,
    summary: String(body.summary || "").trim().slice(0, 500),
    description: String(body.description || "").trim().slice(0, 8000),
    highlights: String(body.highlights || "").trim().slice(0, 4000),
    priceNote: String(body.price_note || "").trim().slice(0, 190),
    imageAlt: String(body.image_alt || "").trim().slice(0, 190) || title,
    sortOrder: Number.isInteger(sortOrder) ? sortOrder : 0,
    isActive: body.is_active === "0" || body.is_active === "false" || body.is_active === false ? 0 : 1,
    requestedSlug: slugify(body.slug || title),
  };
}

async function findService(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM services WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

async function removeImageFile(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/uploads/")) return;
  await fs.unlink(path.join(UPLOAD_DIR, path.basename(imageUrl))).catch(() => {});
}

export async function listServices(req, res) {
  const [services] = await pool.query(`SELECT ${COLUMNS} FROM services ORDER BY category, sort_order, id`);
  res.json(services);
}

export async function getService(req, res) {
  const id = readId(req.params.id, "service id");
  const service = await findService(id);
  if (!service) throw httpError(404, "Service not found");
  res.json(service);
}

export async function createService(req, res) {
  try {
    const input = readInput(req.body);
    if (!input.requestedSlug) throw httpError(400, "Service slug is invalid");

    const slug = await uniqueSlug(pool, "services", input.requestedSlug);

    const [result] = await pool.query(
      `INSERT INTO services
        (title, slug, category, summary, description, highlights, price_note, image, image_alt, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.title,
        slug,
        input.category,
        input.summary,
        input.description,
        input.highlights,
        input.priceNote,
        req.file ? `/uploads/${req.file.filename}` : null,
        input.imageAlt,
        input.sortOrder,
        input.isActive,
      ]
    );

    res.status(201).json(await findService(result.insertId));
  } catch (error) {
    await cleanupFiles(req.file);
    throw error;
  }
}

export async function updateService(req, res) {
  try {
    const id = readId(req.params.id, "service id");
    const existing = await findService(id);
    if (!existing) throw httpError(404, "Service not found");

    const input = readInput(req.body);
    if (!input.requestedSlug) throw httpError(400, "Service slug is invalid");

    const slug = await uniqueSlug(pool, "services", input.requestedSlug, id);
    const image = req.file ? `/uploads/${req.file.filename}` : existing.image;

    await pool.query(
      `UPDATE services
          SET title = ?, slug = ?, category = ?, summary = ?, description = ?, highlights = ?,
              price_note = ?, image = ?, image_alt = ?, sort_order = ?, is_active = ?
        WHERE id = ?`,
      [
        input.title,
        slug,
        input.category,
        input.summary,
        input.description,
        input.highlights,
        input.priceNote,
        image,
        input.imageAlt,
        input.sortOrder,
        input.isActive,
        id,
      ]
    );

    if (req.file && existing.image) await removeImageFile(existing.image);

    res.json(await findService(id));
  } catch (error) {
    await cleanupFiles(req.file);
    throw error;
  }
}

export async function deleteService(req, res) {
  const id = readId(req.params.id, "service id");
  const service = await findService(id);
  if (!service) throw httpError(404, "Service not found");

  await pool.query("DELETE FROM services WHERE id = ?", [id]);
  await removeImageFile(service.image);

  res.json({ ok: true });
}
