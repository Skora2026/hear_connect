import { createHmac } from "node:crypto";
import jwt from "jsonwebtoken";
import pool from "../db.js";

export const COOKIE_NAME = "hc_admin_token";

/** Tie issued admin tokens to the current password hash so password resets revoke older JWTs. */
export function passwordTokenTag(passwordHash) {
  return createHmac("sha256", String(process.env.JWT_SECRET))
    .update(String(passwordHash || ""))
    .digest("hex")
    .slice(0, 16);
}

function isSecureRequest(req) {
  return Boolean(req.secure || req.headers["x-forwarded-proto"] === "https");
}

export function setAdminCookie(res, req, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: isSecureRequest(req),
    path: "/api/admin",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAdminCookie(res, req) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: "strict",
    secure: isSecureRequest(req),
    path: "/api/admin",
  });
}

function readCookieToken(req) {
  const header = req.headers.cookie;
  if (!header) return "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return "";
}

export default async function requireAdmin(req, res, next) {
  try {
    const cookieToken = readCookieToken(req);
    const [scheme, headerToken] = (req.headers.authorization || "").split(" ");
    const token = cookieToken || (scheme === "Bearer" ? headerToken : "");

    if (!token) {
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

    const [rows] = await pool.query(
      "SELECT id, email, password_hash FROM admins WHERE id = ? LIMIT 1",
      [payload.sub]
    );
    if (!rows.length) {
      return res.status(401).json({ error: "Admin account not found" });
    }

    if (payload.pv !== passwordTokenTag(rows[0].password_hash)) {
      return res.status(401).json({ error: "Your session has expired, please sign in again" });
    }

    req.admin = { id: rows[0].id, email: rows[0].email };
    next();
  } catch (error) {
    next(error);
  }
}
