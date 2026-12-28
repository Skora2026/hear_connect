import fs from "node:fs/promises";
import path from "node:path";
import pool from "../db.js";
import { PROOF_DIR, UPLOAD_DIR } from "../middleware/upload.js";

/**
 * Deletes files in server/uploads that no database row references and that are older than
 * UPLOAD_MAX_AGE_HOURS from server/.env (so an upload still being processed is never raced).
 *
 *   npm run cleanup:uploads            # delete
 *   npm run cleanup:uploads -- --dry-run
 */
const MAX_AGE_HOURS = Number(process.env.UPLOAD_MAX_AGE_HOURS);
const dryRun = process.argv.includes("--dry-run");

async function referencedFiles() {
  const [rows] = await pool.query(
    `SELECT image_url AS url FROM product_images
     UNION SELECT image AS url FROM services WHERE image IS NOT NULL
     UNION SELECT image AS url FROM posts WHERE image IS NOT NULL
     UNION SELECT \`value\` AS url FROM site_settings
       WHERE \`key\` = 'payment_qr_image' AND \`value\` LIKE '/uploads/%'
     UNION SELECT payment_proof AS url FROM orders WHERE payment_proof IS NOT NULL`
  );

  const kept = new Set(
    rows
      .map((row) => path.basename(String(row.url || "")))
      .filter((name) => name && name !== ".gitkeep")
  );

  const [postRows] = await pool.query(
    "SELECT content FROM posts WHERE content LIKE '%/uploads/%'"
  );
  for (const row of postRows) {
    for (const match of String(row.content || "").matchAll(/\/uploads\/([A-Za-z0-9._-]+)/g)) {
      if (match[1] && match[1] !== ".gitkeep") kept.add(match[1]);
    }
  }

  return kept;
}

async function main() {
  if (!Number.isFinite(MAX_AGE_HOURS) || MAX_AGE_HOURS <= 0) {
    throw new Error("UPLOAD_MAX_AGE_HOURS must be a positive number in server/.env");
  }
  const referenced = await referencedFiles();
  const cutoff = Date.now() - MAX_AGE_HOURS * 60 * 60 * 1000;

  let removed = 0;
  let kept = 0;

  for (const dir of [UPLOAD_DIR, PROOF_DIR]) {
    const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);

    for (const entry of entries) {
      if (!entry.isFile() || entry.name === ".gitkeep") continue;

      const fullPath = path.join(dir, entry.name);
      if (referenced.has(entry.name)) {
        kept += 1;
        continue;
      }

      const stats = await fs.stat(fullPath);
      if (stats.mtimeMs > cutoff) {
        kept += 1;
        continue;
      }

      if (dryRun) {
        console.log(`[cleanup] would delete ${entry.name}`);
      } else {
        await fs.unlink(fullPath);
        console.log(`[cleanup] deleted ${entry.name}`);
      }
      removed += 1;
    }
  }

  console.log(
    `[cleanup] ${dryRun ? "would remove" : "removed"} ${removed} file(s); kept ${kept} ` +
      `(referenced or newer than ${MAX_AGE_HOURS}h).`
  );
}

main()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error("[cleanup] failed:", error.message);
    await pool.end().catch(() => {});
    process.exitCode = 1;
  });
