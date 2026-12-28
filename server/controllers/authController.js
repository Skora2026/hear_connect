import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../db.js";
import { clearAdminCookie, passwordTokenTag, setAdminCookie } from "../middleware/auth.js";
import { EMAIL_PATTERN, httpError } from "../utils.js";

// Valid hash used only to keep response timing similar when the email doesn't exist.
const DUMMY_HASH = "$2b$10$zNyfxUzxD82i6LFXnn3NiOhmf9yAf96Vb3CwR5Z7bf08MFrAjSzXS";

export async function login(req, res) {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!EMAIL_PATTERN.test(email) || !password) {
    return res.status(400).json({ error: "Enter a valid email and password" });
  }
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ error: "Server auth is not configured" });
  }

  const [rows] = await pool.query(
    "SELECT id, email, password_hash FROM admins WHERE email = ? LIMIT 1",
    [email]
  );
  const admin = rows[0];

  const passwordMatches = await bcrypt.compare(password, admin ? admin.password_hash : DUMMY_HASH);
  if (!admin || !passwordMatches) {
    return res.status(401).json({ error: "Incorrect email or password" });
  }

  const token = jwt.sign(
    { sub: admin.id, email: admin.email, pv: passwordTokenTag(admin.password_hash) },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );

  setAdminCookie(res, req, token);
  res.json({ admin: { id: admin.id, email: admin.email } });
}

export function logout(req, res) {
  clearAdminCookie(res, req);
  res.json({ ok: true });
}

export async function changePassword(req, res) {
  const currentPassword = String(req.body?.current_password || "");
  const newPassword = String(req.body?.new_password || "");

  if (!currentPassword || !newPassword) {
    throw httpError(400, "Enter your current password and a new password");
  }
  if (newPassword.length < 8 || newPassword.length > 72) {
    throw httpError(400, "Your new password must be 8–72 characters");
  }
  if (newPassword === currentPassword) {
    throw httpError(400, "Choose a password different from your current one");
  }

  const [rows] = await pool.query(
    "SELECT id, password_hash FROM admins WHERE id = ? LIMIT 1",
    [req.admin.id]
  );
  const admin = rows[0];

  if (!admin || !(await bcrypt.compare(currentPassword, admin.password_hash))) {
    throw httpError(401, "Your current password is not correct");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await pool.query("UPDATE admins SET password_hash = ? WHERE id = ?", [passwordHash, admin.id]);

  // Rotate the active browser session cookie while older JWTs are invalidated via passwordTokenTag.
  const freshToken = jwt.sign(
    { sub: admin.id, email: req.admin.email, pv: passwordTokenTag(passwordHash) },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
  setAdminCookie(res, req, freshToken);

  res.json({ ok: true });
}

export async function me(req, res) {
  res.json({ admin: req.admin });
}
