import jwt from "jsonwebtoken";
import pool from "../db.js";

export default async function requireAdmin(req, res, next) {
  try {
    const [scheme, token] = (req.headers.authorization || "").split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "Please sign in to continue" });
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: "Server auth is not configured" });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: "Your session has expired, please sign in again" });
    }

    const [rows] = await pool.query("SELECT id, email FROM admins WHERE id = ? LIMIT 1", [payload.sub]);
    if (!rows.length) {
      return res.status(401).json({ error: "Admin account not found" });
    }

    req.admin = rows[0];
    next();
  } catch (error) {
    next(error);
  }
}
