import pool from "../db.js";

const PRODUCT_COLUMNS =
  "id, name, slug, description, price, mrp, stock, category, brand, style, battery, tech_levels, " +
  "hearing_loss, features, is_active, created_at";

function withImages(products, imageRows) {
  const images = new Map();
  for (const row of imageRows) {
    if (!images.has(row.product_id)) images.set(row.product_id, []);
    images.get(row.product_id).push(row.image_url);
  }
  return products.map((product) => {
    const urls = images.get(product.id) || [];
    return { ...product, images: urls, image: urls[0] || null };
  });
}

export async function listProducts(req, res) {
  const [products] = await pool.query(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE is_active = 1 ORDER BY created_at DESC, id DESC`
  );

  const [imageRows] = await pool.query(
    `SELECT pi.product_id, pi.image_url
       FROM product_images pi
       JOIN products p ON p.id = pi.product_id
      WHERE p.is_active = 1
      ORDER BY pi.sort_order, pi.id`
  );

  res.json(withImages(products, imageRows));
}

export async function getProduct(req, res) {
  const [products] = await pool.query(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = ? AND is_active = 1 LIMIT 1`,
    [req.params.slug]
  );

  if (!products.length) {
    return res.status(404).json({ error: "Product not found" });
  }

  const [imageRows] = await pool.query(
    "SELECT product_id, image_url FROM product_images WHERE product_id = ? ORDER BY sort_order, id",
    [products[0].id]
  );

  res.json(withImages(products, imageRows)[0]);
}
