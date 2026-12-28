import bcrypt from "bcrypt";
import pool from "../db.js";
import { EMAIL_PATTERN } from "../utils.js";

/**
 * Creates the admin login from ADMIN_LOGIN_EMAIL and ADMIN_PASSWORD in server/.env.
 * Running it again for an existing email resets that admin's password.
 *
 *   npm run create-admin
 */
async function main() {
  const email = String(process.env.ADMIN_LOGIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");

  if (!EMAIL_PATTERN.test(email)) {
    throw new Error("Set ADMIN_LOGIN_EMAIL to a valid email address in server/.env");
  }
  if (password.length < 8 || password.length > 72) {
    throw new Error("Set ADMIN_PASSWORD to 8–72 characters in server/.env");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO admins (email, password_hash) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
    [email, passwordHash]
  );
  console.log(`[admin] login ready for ${email}`);
}

main()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error("[admin] failed:", error.message);
    await pool.end().catch(() => {});
    process.exitCode = 1;
  });
