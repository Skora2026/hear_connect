import fs from "node:fs/promises";
import path from "node:path";
import pool from "../db.js";
import { UPLOAD_DIR } from "../middleware/upload.js";
import { cleanupFiles, httpError, readId } from "../utils.js";

const COLUMNS = "id, title, description, image";

function readInput(body) {
  const title = String(body.title || "").trim();
  if (title.length < 2 || title.length > 190) {
    throw httpError(400, "Service title must be between 2 and 190 characters");
  }

  return {
    title,
    description: String(body.description || "").trim().slice(0, 5000),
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
  const [services] = await pool.query(`SELECT ${COLUMNS} FROM services ORDER BY id`);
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

    const [result] = await pool.query(
      "INSERT INTO services (title, description, image) VALUES (?, ?, ?)",
      [input.title, input.description, req.file ? `/uploads/${req.file.filename}` : null]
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
    const image = req.file ? `/uploads/${req.file.filename}` : existing.image;

    await pool.query(
      "UPDATE services SET title = ?, description = ?, image = ? WHERE id = ?",
      [input.title, input.description, image, id]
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
