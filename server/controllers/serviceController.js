import pool from "../db.js";
import { httpError } from "../utils.js";

const COLUMNS =
  "id, title, slug, category, summary, description, highlights, price_note, image, image_alt, sort_order";

export async function listServices(req, res) {
  const params = [];
  let where = "WHERE is_active = 1";

  const category = String(req.query.category || "").trim();
  if (category && category !== "All") {
    where += " AND category = ?";
    params.push(category);
  }

  const [services] = await pool.query(
    `SELECT ${COLUMNS} FROM services ${where} ORDER BY category, sort_order, id`,
    params
  );
  res.json(services);
}

export async function getService(req, res) {
  const slug = String(req.params.slug || "").trim();
  if (!slug) throw httpError(400, "Service slug is required");

  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM services WHERE slug = ? AND is_active = 1 LIMIT 1`,
    [slug]
  );
  const service = rows[0];
  if (!service) throw httpError(404, "Service not found");

  res.json(service);
}
