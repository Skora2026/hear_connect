import fs from "node:fs/promises";
import path from "node:path";
import pool from "../db.js";
import { UPLOAD_DIR } from "../middleware/upload.js";
import { cleanupFiles, httpError, readId, slugify, uniqueSlug } from "../utils.js";
import { articleToPlainText, sanitizeArticleHtml } from "../sanitize.js";

const COLUMNS =
  "id, title, slug, content_type, excerpt, content, image, image_alt, meta_title, " +
  "meta_description, meta_keywords, canonical_url, is_published, created_at, updated_at";

const RESERVED_PAGE_SLUGS = new Set([
  "about",
  "services",
  "blogs",
  "products",
  "contact",
  "cart",
  "checkout",
  "order",
  "admin",
  "api",
  "uploads",
  "proofs",
  "media",
  "assets",
  "faq",
  "privacy",
  "terms",
  "shipping-returns",
  "refund-policy",
  "cancellation-refund",
  "hearing-aid-styles",
  "styleguide",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
]);

/** Accept a pasted /uploads or /media path, an https URL, or nothing. */
function readImageUrl(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^\/uploads\/[A-Za-z0-9._-]+$/.test(url)) return url;
  if (/^\/media\/[A-Za-z0-9._/-]+$/.test(url)) return url;
  if (/^https?:\/\/\S+$/i.test(url)) return url.slice(0, 500);
  return null;
}

function readInput(body) {
  const title = String(body.title || "").trim();
  if (title.length < 2 || title.length > 190) {
    throw httpError(400, "Title must be between 2 and 190 characters");
  }

  const contentType = String(body.content_type || "blog").toLowerCase() === "page" ? "page" : "blog";
  const canonical = String(body.canonical_url || "").trim().slice(0, 500);
  if (canonical && !/^https?:\/\/\S+$/i.test(canonical)) {
    throw httpError(400, "Canonical URL must start with http:// or https://");
  }

  const content = sanitizeArticleHtml(body.content || "");
  if (!content && !articleToPlainText(body.content || "")) {
    throw httpError(400, "Article content is required");
  }

  return {
    title,
    contentType,
    excerpt: String(body.excerpt || "").trim().slice(0, 500),
    content,
    imageAlt: String(body.image_alt || "").trim().slice(0, 190),
    metaTitle: String(body.meta_title || "").trim().slice(0, 190),
    metaDescription: String(body.meta_description || "").trim().slice(0, 320),
    metaKeywords: String(body.meta_keywords || "").trim().slice(0, 500),
    canonicalUrl: canonical,
    isPublished:
      body.is_published === "0" || body.is_published === "false" || body.is_published === false ? 0 : 1,
    requestedSlug: slugify(body.slug || title),
    imageUrl: readImageUrl(body.image_url),
  };
}

async function findPost(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM posts WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

async function removeImageFile(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/uploads/")) return;
  await fs.unlink(path.join(UPLOAD_DIR, path.basename(imageUrl))).catch(() => {});
}

export async function listPosts(req, res) {
  const [posts] = await pool.query(
    `SELECT ${COLUMNS} FROM posts ORDER BY created_at DESC, id DESC`
  );
  res.json(posts);
}

export async function getPost(req, res) {
  const id = readId(req.params.id, "post id");
  const post = await findPost(id);
  if (!post) throw httpError(404, "Post not found");
  res.json(post);
}

export async function createPost(req, res) {
  try {
    const input = readInput(req.body);
    if (!input.requestedSlug) throw httpError(400, "Slug is invalid");
    if (input.contentType === "page" && RESERVED_PAGE_SLUGS.has(input.requestedSlug)) {
      throw httpError(400, "That URL path is reserved by the website. Choose a different slug.");
    }
    if (input.imageUrl === null) throw httpError(400, "Image URL must be an /uploads, /media or http(s) address");

    const slug = await uniqueSlug(pool, "posts", input.requestedSlug);
    const image = req.file ? `/uploads/${req.file.filename}` : input.imageUrl || null;

    const [result] = await pool.query(
      `INSERT INTO posts
        (title, slug, content_type, excerpt, content, image, image_alt, meta_title,
         meta_description, meta_keywords, canonical_url, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.title,
        slug,
        input.contentType,
        input.excerpt,
        input.content,
        image,
        input.imageAlt,
        input.metaTitle,
        input.metaDescription,
        input.metaKeywords,
        input.canonicalUrl,
        input.isPublished,
      ]
    );

    res.status(201).json(await findPost(result.insertId));
  } catch (error) {
    await cleanupFiles(req.file);
    throw error;
  }
}

export async function updatePost(req, res) {
  try {
    const id = readId(req.params.id, "post id");
    const existing = await findPost(id);
    if (!existing) throw httpError(404, "Post not found");

    const input = readInput(req.body);
    if (!input.requestedSlug) throw httpError(400, "Slug is invalid");
    if (input.contentType === "page" && RESERVED_PAGE_SLUGS.has(input.requestedSlug)) {
      throw httpError(400, "That URL path is reserved by the website. Choose a different slug.");
    }
    if (input.imageUrl === null) throw httpError(400, "Image URL must be an /uploads, /media or http(s) address");

    const slug = await uniqueSlug(pool, "posts", input.requestedSlug, id);
    const hasImageUrl = Object.prototype.hasOwnProperty.call(req.body, "image_url");
    const image = req.file
      ? `/uploads/${req.file.filename}`
      : hasImageUrl
        ? input.imageUrl || null
        : existing.image;

    await pool.query(
      `UPDATE posts
          SET title = ?, slug = ?, content_type = ?, excerpt = ?, content = ?, image = ?,
              image_alt = ?, meta_title = ?, meta_description = ?, meta_keywords = ?,
              canonical_url = ?, is_published = ?
        WHERE id = ?`,
      [
        input.title,
        slug,
        input.contentType,
        input.excerpt,
        input.content,
        image,
        input.imageAlt,
        input.metaTitle,
        input.metaDescription,
        input.metaKeywords,
        input.canonicalUrl,
        input.isPublished,
        id,
      ]
    );

    if (existing.image && image !== existing.image) await removeImageFile(existing.image);

    res.json(await findPost(id));
  } catch (error) {
    await cleanupFiles(req.file);
    throw error;
  }
}

export async function deletePost(req, res) {
  const id = readId(req.params.id, "post id");
  const post = await findPost(id);
  if (!post) throw httpError(404, "Post not found");

  await pool.query("DELETE FROM posts WHERE id = ?", [id]);
  await removeImageFile(post.image);

  res.json({ ok: true });
}
