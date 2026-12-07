import pool from "../db.js";

export async function listServices(req, res) {
  const [services] = await pool.query(
    "SELECT id, title, description, image FROM services ORDER BY id"
  );
  res.json(services);
}
