import pool from "../db.js";
import { httpError, readId } from "../utils.js";

const ENQUIRY_COLUMNS =
  "id, source, name, phone, email, message, is_minor, guardian_confirmed, status, email_status, created_at, updated_at";

const STATUSES = new Set(["new", "contacted", "closed"]);
const SOURCES = new Set(["contact", "consultation"]);

export async function listEnquiries(req, res) {
  const status = String(req.query.status || "").trim();
  const source = String(req.query.source || "").trim();
  const q = String(req.query.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(req.query.page ?? "1", 10) || 1);
  const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit ?? "50", 10) || 50));
  const offset = (page - 1) * limit;

  if (status && !STATUSES.has(status)) throw httpError(400, "Unknown enquiry status filter");
  if (source && !SOURCES.has(source)) throw httpError(400, "Unknown enquiry source filter");

  const where = [];
  const params = [];
  if (status) {
    where.push("status = ?");
    params.push(status);
  }
  if (source) {
    where.push("source = ?");
    params.push(source);
  }
  if (q) {
    where.push("(name LIKE ? OR phone LIKE ? OR email LIKE ? OR message LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM enquiries ${whereSql}`, params);

  const [enquiries] = await pool.query(
    `SELECT ${ENQUIRY_COLUMNS} FROM enquiries ${whereSql}
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.set("X-Total-Count", String(Number(countRow.total) || 0));
  res.json(enquiries);
}

export async function getEnquiryStats(req, res) {
  const [[row]] = await pool.query(
    `SELECT
       COUNT(*) AS total_enquiries,
       COALESCE(SUM(status = 'new'), 0) AS new_enquiries,
       COALESCE(SUM(status = 'new' AND source = 'consultation'), 0) AS new_consultations
     FROM enquiries`
  );

  res.json({
    total_enquiries: Number(row.total_enquiries) || 0,
    new_enquiries: Number(row.new_enquiries) || 0,
    new_consultations: Number(row.new_consultations) || 0,
  });
}

export async function getEnquiry(req, res) {
  const id = readId(req.params.id, "enquiry id");
  const [rows] = await pool.query(`SELECT ${ENQUIRY_COLUMNS} FROM enquiries WHERE id = ? LIMIT 1`, [id]);
  if (!rows.length) throw httpError(404, "Enquiry not found");
  res.json(rows[0]);
}

export async function updateEnquiry(req, res) {
  const id = readId(req.params.id, "enquiry id");
  const status = String(req.body?.status || "").trim();
  if (!STATUSES.has(status)) {
    throw httpError(400, "Choose new, contacted or closed for this enquiry");
  }

  const [existing] = await pool.query("SELECT id FROM enquiries WHERE id = ? LIMIT 1", [id]);
  if (!existing.length) throw httpError(404, "Enquiry not found");

  await pool.query("UPDATE enquiries SET status = ? WHERE id = ?", [status, id]);
  const [rows] = await pool.query(`SELECT ${ENQUIRY_COLUMNS} FROM enquiries WHERE id = ? LIMIT 1`, [id]);
  res.json(rows[0]);
}

export async function deleteEnquiry(req, res) {
  const id = readId(req.params.id, "enquiry id");
  const [existing] = await pool.query("SELECT id FROM enquiries WHERE id = ? LIMIT 1", [id]);
  if (!existing.length) throw httpError(404, "Enquiry not found");

  await pool.query("DELETE FROM enquiries WHERE id = ?", [id]);
  res.json({ ok: true });
}
