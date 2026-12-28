import fs from "node:fs/promises";
import path from "node:path";
import pool from "../db.js";
import { UPLOAD_DIR } from "../middleware/upload.js";
import { cleanupFiles, httpError, readId } from "../utils.js";

const PRODUCT_COLUMNS =
  "id, name, slug, description, price, mrp, stock, category, brand, style, battery, tech_levels, " +
  "hearing_loss, features, is_active, created_at";

/** Short catalogue attributes shown in the product spec table. */
const SPEC_FIELDS = [
  ["brand", 60],
  ["style", 80],
  ["battery", 160],
  ["tech_levels", 160],
  ["hearing_loss", 160],
];

function toSlug(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 190);
}

function parseMoney(value, label) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 99999999) {
    throw httpError(400, `${label} must be a number of 0 or more`);
  }
  return Math.round(amount * 100) / 100;
}

function readInput(body) {
  const name = String(body.name || "").trim();
  if (name.length < 2 || name.length > 190) {
    throw httpError(400, "Product name must be between 2 and 190 characters");
  }

  const slug = toSlug(body.slug || name);
  if (!slug) throw httpError(400, "Product slug is invalid");

  const rawStock = String(body.stock ?? "0").trim();
  const stock = /^\d+$/.test(rawStock) ? Number(rawStock) : NaN;
  if (!Number.isInteger(stock) || stock < 0 || stock > 1000000) {
    throw httpError(400, "Stock must be a whole number of 0 or more");
  }

  const spec = {};
  for (const [field, max] of SPEC_FIELDS) {
    spec[field] = String(body[field] || "").trim().slice(0, max);
  }

  return {
    name,
    slug,
    description: String(body.description || "").trim(),
    price: parseMoney(body.price, "Price"),
    mrp: body.mrp === "" || body.mrp == null ? null : parseMoney(body.mrp, "MRP"),
    stock,
    category: String(body.category || "General").trim().slice(0, 80) || "General",
    ...spec,
    features: String(body.features || "").trim().slice(0, 2000),
    isActive: body.is_active === "0" || body.is_active === "false" || body.is_active === false ? 0 : 1,
  };
}

function shapeProduct(row, imageRows) {
  return {
    ...row,
    images: imageRows.map((image) => ({ id: image.id, url: image.image_url })),
  };
}

async function findProduct(id) {
  const [products] = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ? LIMIT 1`, [id]);
  if (!products.length) return null;

  const [images] = await pool.query(
    "SELECT id, image_url FROM product_images WHERE product_id = ? ORDER BY sort_order, id",
    [id]
  );

  return shapeProduct(products[0], images);
}

async function addImages(db, productId, files = []) {
  if (!files.length) return;

  const [[row]] = await db.query(
    "SELECT COALESCE(MAX(sort_order), -1) AS highest FROM product_images WHERE product_id = ?",
    [productId]
  );

  const values = files.map((file, index) => [
    productId,
    `/uploads/${file.filename}`,
    row.highest + 1 + index,
  ]);

  await db.query("INSERT INTO product_images (product_id, image_url, sort_order) VALUES ?", [values]);
}

async function removeImages(db, productId, imageIds) {
  if (!imageIds.length) return [];

  const [images] = await db.query(
    "SELECT id, image_url FROM product_images WHERE product_id = ? AND id IN (?)",
    [productId, imageIds]
  );

  if (!images.length) return [];

  await db.query("DELETE FROM product_images WHERE product_id = ? AND id IN (?)", [productId, imageIds]);
  return images;
}

async function unlinkUploadPaths(imageUrls) {
  for (const url of imageUrls) {
    if (url?.startsWith("/uploads/")) {
      await fs.unlink(path.join(UPLOAD_DIR, path.basename(url))).catch(() => {});
    }
  }
}

function readRemovedImageIds(raw) {
  if (!raw) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw httpError(400, "Invalid image removal list");
  }
  if (!Array.isArray(parsed)) throw httpError(400, "Invalid image removal list");
  return parsed.map(Number).filter((id) => Number.isInteger(id) && id > 0);
}

export async function listProducts(req, res) {
  const [products] = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY created_at DESC, id DESC`);

  const [imageRows] = await pool.query(
    "SELECT id, product_id, image_url FROM product_images ORDER BY sort_order, id"
  );

  const grouped = new Map();
  for (const image of imageRows) {
    if (!grouped.has(image.product_id)) grouped.set(image.product_id, []);
    grouped.get(image.product_id).push(image);
  }

  res.json(products.map((product) => shapeProduct(product, grouped.get(product.id) || [])));
}

export async function getProduct(req, res) {
  const id = readId(req.params.id, "product id");
  const product = await findProduct(id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json(product);
}

export async function createProduct(req, res) {
  let insertId;
  try {
    const input = readInput(req.body);
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      try {
        const [result] = await connection.query(
          `INSERT INTO products (name, slug, description, price, mrp, stock, category,
                                brand, style, battery, tech_levels, hearing_loss, features, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            input.name, input.slug, input.description, input.price, input.mrp, input.stock,
            input.category, input.brand, input.style, input.battery, input.tech_levels,
            input.hearing_loss, input.features, input.isActive,
          ]
        );
        insertId = result.insertId;
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") throw httpError(409, "A product with this slug already exists");
        throw error;
      }

      await addImages(connection, insertId, req.files);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    await cleanupFiles(req.files);
    throw error;
  }

  res.status(201).json(await findProduct(insertId));
}

export async function updateProduct(req, res) {
  let id;
  let removedImages = [];

  try {
    id = readId(req.params.id, "product id");
    const existing = await findProduct(id);
    if (!existing) throw httpError(404, "Product not found");

    const input = readInput(req.body);
    const removeIds = readRemovedImageIds(req.body.removeImageIds);
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      try {
        await connection.query(
          `UPDATE products
              SET name = ?, slug = ?, description = ?, price = ?, mrp = ?, stock = ?, category = ?,
                  brand = ?, style = ?, battery = ?, tech_levels = ?, hearing_loss = ?, features = ?,
                  is_active = ?
            WHERE id = ?`,
          [
            input.name, input.slug, input.description, input.price, input.mrp, input.stock,
            input.category, input.brand, input.style, input.battery, input.tech_levels,
            input.hearing_loss, input.features, input.isActive, id,
          ]
        );
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") throw httpError(409, "A product with this slug already exists");
        throw error;
      }

      removedImages = await removeImages(connection, id, removeIds);
      await addImages(connection, id, req.files);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    await cleanupFiles(req.files);
    throw error;
  }

  await unlinkUploadPaths(removedImages.map((image) => image.image_url));
  res.json(await findProduct(id));
}

export async function setProductStatus(req, res) {
  const id = readId(req.params.id, "product id");
  const raw = req.body?.is_active;
  const isActive =
    raw === true || raw === 1 || raw === "1" || raw === "true"
      ? 1
      : raw === false || raw === 0 || raw === "0" || raw === "false"
        ? 0
        : null;
  if (isActive === null) throw httpError(400, "Send is_active as true or false");

  const [existing] = await pool.query("SELECT id FROM products WHERE id = ? LIMIT 1", [id]);
  if (!existing.length) throw httpError(404, "Product not found");

  await pool.query("UPDATE products SET is_active = ? WHERE id = ?", [isActive, id]);
  res.json(await findProduct(id));
}

export async function deleteProduct(req, res) {
  const id = readId(req.params.id, "product id");
  const product = await findProduct(id);
  if (!product) return res.status(404).json({ error: "Product not found" });

  await pool.query("DELETE FROM products WHERE id = ?", [product.id]);
  await unlinkUploadPaths(product.images.map((image) => image.url));

  res.json({ ok: true });
}
