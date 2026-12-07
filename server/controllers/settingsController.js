import pool from "../db.js";

export async function getSettings(req, res) {
  const [rows] = await pool.query("SELECT `key`, `value` FROM site_settings");

  const settings = {};
  for (const row of rows) {
    settings[row.key] = row.value ?? "";
  }

  res.json(settings);
}
