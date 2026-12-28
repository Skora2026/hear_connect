import pool from "../db.js";
import { httpError } from "../utils.js";
import { articleToPlainText, sanitizeArticleHtml } from "../sanitize.js";

const PUBLIC_COLUMNS =
  "id, title, slug, content_type, excerpt, content, image, image_alt, meta_title, " +
  "meta_description, meta_keywords, canonical_url, created_at, updated_at";

/** Remove script/style/iframe payloads even if a caller bypasses the editor sanitizer. */
function cleanContent(html) {
  const safe = sanitizeArticleHtml(html);
  if (!safe && articleToPlainText(html)) {
    const text = articleToPlainText(html);
    return `<p>${text.replace(/[<>&]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[char]))}</p>`;
  }
  return safe;
}

export async function listPosts(req, res) {
  const type = String(req.query.type || "").trim();
  const params = [];
  let where = "WHERE is_published = 1";

  if (type === "blog" || type === "page") {
    where += " AND content_type = ?";
    params.push(type);
  }

  const [posts] = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM posts ${where} ORDER BY created_at DESC, id DESC`,
    params
  );
  res.json(posts);
}

export async function getPost(req, res) {
  const slug = String(req.params.slug || "").trim();
  if (!slug) throw httpError(400, "Post slug is required");

  const [rows] = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM posts WHERE slug = ? AND is_published = 1 LIMIT 1`,
    [slug]
  );
  const post = rows[0];
  if (!post) throw httpError(404, "Article not found");

  post.content = cleanContent(post.content);
  res.json(post);
}
