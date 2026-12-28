import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-do-not-use-in-prod";
// Keep the test run independent of whatever server/.env holds on this machine.
process.env.DB_HOST = process.env.DB_HOST || "127.0.0.1";
process.env.DB_PORT = process.env.DB_PORT || "3306";
process.env.DB_USER = process.env.DB_USER || "test";
process.env.DB_PASSWORD = process.env.DB_PASSWORD ?? "";
process.env.DB_NAME = process.env.DB_NAME || "hear_connect_test";
process.env.SMTP_HOST = "";
process.env.MAIL_FROM = "";
process.env.ADMIN_EMAIL = "";

const { default: pool } = await import("../db.js");
const { default: app } = await import("../app.js");
const { PROOF_DIR, UPLOAD_DIR } = await import("../middleware/upload.js");
const { passwordTokenTag } = await import("../middleware/auth.js");

const ADMIN = {
  id: 1,
  email: "admin@hearconnect.in",
  // bcrypt hash for "admin123" from schema.sql
  password_hash: "$2b$10$zNyfxUzxD82i6LFXnn3NiOhmf9yAf96Vb3CwR5Z7bf08MFrAjSzXS",
};

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
);

function createMemoryStore() {
  let nextOrderId = 1;
  let nextOrderItemId = 1;
  let nextProductId = 3;
  let nextImageId = 1;
  let nextPostId = 1;

  const state = {
    adminHash: ADMIN.password_hash,
    services: [
      {
        id: 1,
        title: "Hearing Assessment",
        slug: "hearing-assessment",
        category: "Audiology",
        summary: "Full diagnostic audiometry in a sound-treated room.",
        description: "Full diagnostic audiometry in a sound-treated room.",
        highlights: "Otoscopy\nPure-tone audiometry",
        price_note: "30–60 minutes",
        image: null,
        image_alt: "Hearing assessment",
        sort_order: 0,
        is_active: 1,
        updated_at: new Date().toISOString(),
      },
    ],
    posts: [],
    settings: {
      phone: "+91 98765 43210",
      email: "care@hearconnect.in",
      upi_id: "clinic@upi",
      payment_qr_image: "",
    },
    products: new Map([
      [1, { id: 1, name: "BTE Aid", slug: "bte-aid", description: "", price: 8900, mrp: 11500, stock: 3, category: "Hearing Aids", is_active: 1, created_at: new Date().toISOString() }],
      [2, { id: 2, name: "Care Kit", slug: "care-kit", description: "", price: 650, mrp: 850, stock: 5, category: "Accessories", is_active: 1, created_at: new Date().toISOString() }],
      [3, { id: 3, name: "Fitting Device", slug: "fitting-device", description: "", price: 0, mrp: null, stock: 2, category: "Hearing Aids", is_active: 1, created_at: new Date().toISOString() }],
    ]),
    productImages: new Map(),
    orders: new Map(),
    orderItems: [],
    consentLogs: [],
    enquiries: [],
  };

  function filterEnquiries(normalized, params) {
    const whereSql =
      normalized.split(" WHERE ")[1]?.split(" ORDER BY ")[0]?.split(" LIMIT ")[0] || "";
    let list = [...state.enquiries];
    let index = 0;
    if (whereSql.includes("status = ?")) {
      const value = params[index++];
      list = list.filter((row) => row.status === value);
    }
    if (whereSql.includes("source = ?")) {
      const value = params[index++];
      list = list.filter((row) => row.source === value);
    }
    if (whereSql.includes("LIKE ?")) {
      const likes = params
        .slice(index, index + 4)
        .map((value) => String(value).replace(/%/g, "").toLowerCase());
      list = list.filter((row) =>
        [row.name, row.phone, row.email || "", row.message].some((field) =>
          likes.some((like) => String(field).toLowerCase().includes(like))
        )
      );
    }
    return list;
  }

  async function query(sql, params = []) {
    const normalized = sql.replace(/\s+/g, " ").trim();

    if (normalized === "SELECT 1") return [[{ 1: 1 }]];

    // ---- enquiries inbox and CSV export ----
    if (normalized.startsWith("INSERT INTO enquiries")) {
      const id = state.enquiries.length ? Math.max(...state.enquiries.map((row) => row.id)) + 1 : 1;
      state.enquiries.push({
        id,
        source: params[0],
        name: params[1],
        phone: params[2],
        email: params[3],
        message: params[4],
        is_minor: Number(params[5]) || 0,
        guardian_confirmed: Number(params[6]) || 0,
        status: "new",
        email_status: "pending",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return [{ insertId: id }];
    }
    if (normalized.startsWith("UPDATE enquiries SET email_status = ?")) {
      const enquiry = state.enquiries.find((row) => row.id === Number(params[1]));
      if (enquiry) enquiry.email_status = params[0];
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("UPDATE enquiries SET status = ?")) {
      const enquiry = state.enquiries.find((row) => row.id === Number(params[1]));
      if (!enquiry) return [{ affectedRows: 0 }];
      enquiry.status = params[0];
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("DELETE FROM enquiries WHERE id = ?")) {
      const before = state.enquiries.length;
      state.enquiries = state.enquiries.filter((row) => row.id !== Number(params[0]));
      return [{ affectedRows: before - state.enquiries.length }];
    }
    if (normalized.includes("AS total_enquiries")) {
      return [[{
        total_enquiries: state.enquiries.length,
        new_enquiries: state.enquiries.filter((row) => row.status === "new").length,
        new_consultations: state.enquiries.filter((row) => row.status === "new" && row.source === "consultation").length,
      }]];
    }
    if (normalized.startsWith("SELECT COALESCE(SUM(status = 'new'), 0) AS new_enquiries FROM enquiries")) {
      return [[{ new_enquiries: state.enquiries.filter((row) => row.status === "new").length }]];
    }
    if (normalized.startsWith("SELECT COUNT(*) AS total FROM enquiries")) {
      return [[{ total: filterEnquiries(normalized, params).length }]];
    }
    if (normalized === "SELECT id FROM enquiries WHERE id = ? LIMIT 1") {
      const enquiry = state.enquiries.find((row) => row.id === Number(params[0]));
      return [enquiry ? [{ id: enquiry.id }] : []];
    }
    if (normalized.startsWith("SELECT id, source, name, phone")) {
      if (normalized.includes("WHERE id = ?")) {
        const enquiry = state.enquiries.find((row) => row.id === Number(params[0]));
        return [enquiry ? [{ ...enquiry }] : []];
      }
      const list = filterEnquiries(normalized, params).sort((a, b) =>
        a.created_at === b.created_at ? b.id - a.id : a.created_at < b.created_at ? 1 : -1
      );
      const limit = Number(params[params.length - 2]);
      const offset = Number(params[params.length - 1]);
      return [list.slice(offset, offset + limit).map((row) => ({ ...row }))];
    }
    if (
      normalized.startsWith("SELECT id, order_no, customer_name, phone, email, address") &&
      normalized.includes("FROM orders") &&
      !normalized.includes("LIMIT ? OFFSET ?")
    ) {
      return [[...state.orders.values()].sort((a, b) =>
        a.created_at === b.created_at ? b.id - a.id : a.created_at < b.created_at ? 1 : -1
      )];
    }
    if (normalized.startsWith("SELECT order_id, name, qty FROM order_items WHERE order_id IN")) {
      const ids = new Set(params.map(Number));
      return [state.orderItems.filter((item) => ids.has(Number(item.order_id)))];
    }
    if (normalized.startsWith("SELECT id FROM products WHERE id = ? LIMIT 1")) {
      const product = state.products.get(Number(params[0]));
      return [product ? [{ id: product.id }] : []];
    }
    if (normalized.startsWith("UPDATE products SET is_active = ? WHERE id = ?")) {
      const product = state.products.get(Number(params[1]));
      if (!product) return [{ affectedRows: 0 }];
      product.is_active = Number(params[0]);
      return [{ affectedRows: 1 }];
    }

    // ---- public catalogue, services and settings ----
    if (normalized.startsWith("SELECT slug, created_at FROM products WHERE is_active = 1")) {
      return [[...state.products.values()].filter((p) => p.is_active).map((p) => ({ slug: p.slug, created_at: p.created_at }))];
    }
    if (normalized.startsWith("SELECT name, slug, category, brand, style FROM products WHERE is_active = 1")) {
      return [[...state.products.values()].filter((p) => p.is_active).map((p) => ({ name: p.name, slug: p.slug, category: p.category, brand: p.brand || null, style: p.style || null }))];
    }
    if (normalized.startsWith("SELECT id, title, slug, category, summary, description, highlights, price_note, image, image_alt, sort_order FROM services")) {
      const active = state.services.filter((service) => service.is_active);
      if (normalized.includes("WHERE slug = ?")) {
        const match = active.find((service) => service.slug === params[0]);
        return [match ? [{ ...match }] : []];
      }
      const category = normalized.includes("AND category = ?") ? params[0] : null;
      return [active
        .filter((service) => !category || service.category === category)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map((service) => ({ ...service }))];
    }
    if (normalized.startsWith("SELECT title, slug, summary FROM services")) {
      return [state.services
        .filter((service) => service.is_active)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map(({ title, slug, summary }) => ({ title, slug, summary }))];
    }
    if (normalized.startsWith("SELECT slug, updated_at FROM services")) {
      return [state.services
        .filter((service) => service.is_active)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map(({ slug, updated_at }) => ({ slug, updated_at }))];
    }
    if (normalized.startsWith("SELECT 1 FROM services WHERE slug = ?")) {
      return [state.services.some((service) => service.slug === params[0] && service.is_active) ? [{ 1: 1 }] : []];
    }
    if (normalized.startsWith("SELECT slug, content_type, updated_at FROM posts")) {
      return [state.posts
        .filter((post) => post.is_published)
        .map(({ slug, content_type, updated_at }) => ({ slug, content_type, updated_at }))];
    }
    if (normalized.startsWith("SELECT title, slug, content_type, excerpt FROM posts")) {
      return [state.posts
        .filter((post) => post.is_published)
        .map(({ title, slug, content_type, excerpt }) => ({ title, slug, content_type, excerpt }))];
    }
    if (normalized.startsWith("SELECT 1 FROM posts WHERE slug = ?")) {
      return [state.posts.some((post) => post.slug === params[0] && post.is_published) ? [{ 1: 1 }] : []];
    }
    if (normalized.startsWith("SELECT id FROM posts WHERE slug = ?")) {
      const ignoreId = normalized.includes("AND id <> ?") ? Number(params[1]) : null;
      const hit = state.posts.find((post) => post.slug === params[0] && post.id !== ignoreId);
      return [hit ? [{ id: hit.id }] : []];
    }
    if (normalized.startsWith("INSERT INTO posts")) {
      const id = nextPostId++;
      const now = new Date().toISOString();
      state.posts.push({
        id,
        title: params[0],
        slug: params[1],
        content_type: params[2],
        excerpt: params[3],
        content: params[4],
        image: params[5],
        image_alt: params[6],
        meta_title: params[7],
        meta_description: params[8],
        meta_keywords: params[9],
        canonical_url: params[10],
        is_published: params[11],
        created_at: now,
        updated_at: now,
      });
      return [{ insertId: id }];
    }
    if (normalized.startsWith("UPDATE posts SET")) {
      const post = state.posts.find((entry) => entry.id === Number(params[12]));
      if (post) {
        Object.assign(post, {
          title: params[0],
          slug: params[1],
          content_type: params[2],
          excerpt: params[3],
          content: params[4],
          image: params[5],
          image_alt: params[6],
          meta_title: params[7],
          meta_description: params[8],
          meta_keywords: params[9],
          canonical_url: params[10],
          is_published: params[11],
          updated_at: new Date().toISOString(),
        });
      }
      return [{ affectedRows: post ? 1 : 0 }];
    }
    if (normalized.startsWith("DELETE FROM posts WHERE id = ?")) {
      state.posts = state.posts.filter((entry) => entry.id !== Number(params[0]));
      return [{ affectedRows: 1 }];
    }
    if (normalized.includes("FROM posts WHERE slug = ? AND is_published = 1")) {
      const post = state.posts.find((entry) => entry.slug === params[0] && entry.is_published);
      return [post ? [{ ...post }] : []];
    }
    if (normalized.includes("FROM posts WHERE id = ?")) {
      const post = state.posts.find((entry) => entry.id === Number(params[0]));
      return [post ? [{ ...post }] : []];
    }
    if (normalized.includes("FROM posts WHERE is_published = 1")) {
      const type = normalized.includes("AND content_type = ?") ? params[0] : null;
      return [state.posts.filter((entry) => entry.is_published && (!type || entry.content_type === type))];
    }
    if (normalized.includes("FROM posts ORDER BY")) {
      return [[...state.posts]];
    }
    if (normalized.startsWith("SELECT 1 FROM products WHERE slug = ?")) {
      const product = [...state.products.values()].find((p) => p.slug === params[0] && p.is_active);
      return [product ? [{ 1: 1 }] : []];
    }
    if (normalized.startsWith("SELECT id, name, slug, description, price, mrp, stock, category, brand, style, battery, tech_levels, hearing_loss, features, is_active, created_at FROM products WHERE is_active = 1 ORDER BY")) {
      return [[...state.products.values()].filter((p) => p.is_active).sort((a, b) => b.id - a.id)];
    }
    if (normalized.startsWith("SELECT product_id, image_url FROM product_images WHERE product_id = ?")) {
      return [[...(state.productImages.get(Number(params[0])) || [])]];
    }
    if (normalized.startsWith("SELECT pi.product_id, pi.image_url")) {
      const rows = [];
      for (const [productId, images] of state.productImages) {
        const product = state.products.get(productId);
        if (!product?.is_active) continue;
        for (const image of images) rows.push({ product_id: productId, image_url: image.image_url });
      }
      return [rows];
    }
    if (normalized.startsWith("SELECT id, name, slug, description, price, mrp, stock, category, brand, style, battery, tech_levels, hearing_loss, features, is_active, created_at FROM products WHERE slug = ?")) {
      const product = [...state.products.values()].find((p) => p.slug === params[0] && p.is_active);
      return [product ? [{ ...product }] : []];
    }
    if (normalized.startsWith("SELECT `key`, `value` FROM site_settings")) {
      return [Object.entries(state.settings).map(([key, value]) => ({ key, value }))];
    }
    if (normalized.startsWith("SELECT `value` FROM site_settings WHERE `key` = 'payment_qr_image'")) {
      return [[{ value: state.settings.payment_qr_image }]];
    }
    if (normalized.startsWith("INSERT INTO site_settings")) {
      for (let index = 0; index < params.length; index += 2) {
        state.settings[params[index]] = params[index + 1];
      }
      return [{ affectedRows: params.length / 2 }];
    }

    // ---- admin password ----
    if (normalized.startsWith("SELECT id, password_hash FROM admins WHERE id = ?")) {
      return [params[0] === ADMIN.id ? [{ id: ADMIN.id, password_hash: state.adminHash }] : []];
    }
    if (normalized.startsWith("UPDATE admins SET password_hash = ?")) {
      state.adminHash = params[0];
      return [{ affectedRows: 1 }];
    }

    // ---- public order lookup ----
    if (normalized.includes("FROM orders WHERE order_no = ?")) {
      const order = [...state.orders.values()].find((entry) => entry.order_no === params[0]);
      return [order ? [{ ...order }] : []];
    }
    if (normalized.startsWith("SELECT name, price, qty FROM order_items WHERE order_id = ?")) {
      return [
        state.orderItems
          .filter((item) => item.order_id === Number(params[0]))
          .map(({ name, price, qty }) => ({ name, price, qty })),
      ];
    }

    // ---- dashboard aggregates ----
    const allOrders = [...state.orders.values()];
    const paidOrders = allOrders.filter(
      (order) => order.payment_status === "paid" && order.order_status !== "cancelled"
    );
    const paidRevenue = paidOrders.reduce((sum, order) => sum + Number(order.total), 0);

    if (normalized.includes("paid_orders")) {
      return [[{
        orders: allOrders.length,
        revenue: paidRevenue,
        paid_orders: paidOrders.length,
        pending_payments: allOrders.filter((order) => order.payment_status === "pending").length,
      }]];
    }
    if (normalized.includes("AS units")) {
      const units = state.orderItems
        .filter((item) => paidOrders.some((order) => order.id === item.order_id))
        .reduce((sum, item) => sum + Number(item.qty), 0);
      return [[{ units }]];
    }
    if (normalized.includes("DATE_FORMAT(DATE(created_at)")) {
      const byDay = new Map();
      for (const order of allOrders) {
        const day = String(order.created_at).slice(0, 10);
        const row = byDay.get(day) || { day, revenue: 0, orders: 0 };
        row.orders += 1;
        if (order.payment_status === "paid" && order.order_status !== "cancelled") {
          row.revenue += Number(order.total);
        }
        byDay.set(day, row);
      }
      return [[...byDay.values()]];
    }
    if (normalized.includes("GROUP BY order_status")) {
      const counts = new Map();
      for (const order of allOrders) {
        counts.set(order.order_status, (counts.get(order.order_status) || 0) + 1);
      }
      return [[...counts].map(([status, count]) => ({ status, count }))];
    }
    if (normalized.includes("GROUP BY payment_status")) {
      const counts = new Map();
      for (const order of allOrders) {
        counts.set(order.payment_status, (counts.get(order.payment_status) || 0) + 1);
      }
      return [[...counts].map(([status, count]) => ({ status, count }))];
    }
    if (normalized.includes("ORDER BY revenue DESC")) {
      const byName = new Map();
      for (const item of state.orderItems) {
        if (!paidOrders.some((order) => order.id === item.order_id)) continue;
        const row = byName.get(item.name) || { name: item.name, units: 0, revenue: 0 };
        row.units += Number(item.qty);
        row.revenue += Number(item.price) * Number(item.qty);
        byName.set(item.name, row);
      }
      return [[...byName.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5)];
    }
    if (normalized.startsWith("SELECT id, email, password_hash FROM admins WHERE id = ?")) {
      return [params[0] === ADMIN.id ? [{ id: ADMIN.id, email: ADMIN.email, password_hash: state.adminHash }] : []];
    }
    if (normalized.startsWith("SELECT id, email, password_hash FROM admins WHERE email = ?")) {
      return [params[0] === ADMIN.email ? [{ ...ADMIN, password_hash: state.adminHash }] : []];
    }
    if (normalized.includes("FROM products WHERE id IN (")) {
      return [params.map((id) => state.products.get(Number(id))).filter(Boolean)];
    }
    if (normalized.startsWith("SELECT id, name, slug, description, price, mrp, stock, category, brand, style, battery, tech_levels, hearing_loss, features, is_active, created_at FROM products WHERE id = ?")) {
      const p = state.products.get(Number(params[0]));
      return [p ? [{ ...p }] : []];
    }
    if (normalized.startsWith("SELECT id, image_url FROM product_images WHERE product_id = ? ORDER BY")) {
      return [[...(state.productImages.get(Number(params[0])) || [])]];
    }
    if (normalized.startsWith("SELECT id, image_url FROM product_images WHERE product_id = ? AND id IN")) {
      const imgs = state.productImages.get(Number(params[0])) || [];
      const ids = new Set(params[1].map(Number));
      return [imgs.filter((img) => ids.has(img.id))];
    }
    if (normalized.startsWith("DELETE FROM product_images WHERE product_id = ? AND id IN")) {
      const imgs = state.productImages.get(Number(params[0])) || [];
      const ids = new Set(params[1].map(Number));
      state.productImages.set(Number(params[0]), imgs.filter((img) => !ids.has(img.id)));
      return [{ affectedRows: ids.size }];
    }
    if (normalized.startsWith("SELECT COALESCE(MAX(sort_order), -1) AS highest FROM product_images")) {
      const imgs = state.productImages.get(Number(params[0])) || [];
      return [[{ highest: imgs.reduce((m, i) => Math.max(m, i.sort_order), -1) }]];
    }
    if (normalized.startsWith("INSERT INTO product_images")) {
      for (const [productId, imageUrl, sortOrder] of params[0]) {
        const list = state.productImages.get(productId) || [];
        list.push({ id: nextImageId++, product_id: productId, image_url: imageUrl, sort_order: sortOrder });
        state.productImages.set(productId, list);
      }
      return [{ affectedRows: params[0].length }];
    }
    if (normalized.startsWith("INSERT INTO products")) {
      const id = nextProductId++;
      state.products.set(id, {
        id,
        name: params[0],
        slug: params[1],
        description: params[2],
        price: params[3],
        mrp: params[4],
        stock: params[5],
        category: params[6],
        brand: params[7],
        style: params[8],
        battery: params[9],
        tech_levels: params[10],
        hearing_loss: params[11],
        features: params[12],
        is_active: params[13],
        created_at: new Date().toISOString(),
      });
      return [{ insertId: id }];
    }
    if (normalized.startsWith("UPDATE products SET name = ?")) {
      const id = Number(params[14]);
      const p = state.products.get(id);
      if (!p) return [{ affectedRows: 0 }];
      Object.assign(p, {
        name: params[0],
        slug: params[1],
        description: params[2],
        price: params[3],
        mrp: params[4],
        stock: params[5],
        category: params[6],
        brand: params[7],
        style: params[8],
        battery: params[9],
        tech_levels: params[10],
        hearing_loss: params[11],
        features: params[12],
        is_active: params[13],
      });
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("UPDATE products SET stock = stock - ?")) {
      const p = state.products.get(Number(params[1]));
      if (p) p.stock -= Number(params[0]);
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("UPDATE products SET stock = stock + ?")) {
      const p = state.products.get(Number(params[1]));
      if (p) p.stock += Number(params[0]);
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("INSERT INTO orders")) {
      const id = nextOrderId++;
      state.orders.set(id, {
        id,
        order_no: params[0],
        customer_name: params[1],
        phone: params[2],
        email: params[3],
        address: params[4],
        total: params[5],
        payment_method: params[6],
        payment_status: "pending",
        order_status: "new",
        txn_id: params[7],
        payment_proof: params[8],
        email_status: "pending",
        consent_at: params[9],
        consent_version: params[10],
        guardian_confirmed: params[11],
        rejection_reason: null,
        confirmed_at: null,
        is_seen: 0,
        created_at: new Date().toISOString(),
      });
      return [{ insertId: id }];
    }
    if (normalized.startsWith("INSERT INTO consent_logs")) {
      state.consentLogs.push({
        id: state.consentLogs.length + 1,
        source: params[0],
        contact_hash: params[1],
        consent_version: params[2],
        guardian_confirmed: params[3],
        consent_at: new Date().toISOString(),
      });
      return [{ insertId: state.consentLogs.length }];
    }
    if (normalized.startsWith("INSERT INTO order_items")) {
      for (const [orderId, productId, name, price, qty] of params[0]) {
        state.orderItems.push({ id: nextOrderItemId++, order_id: orderId, product_id: productId, name, price, qty });
      }
      return [{ affectedRows: params[0].length }];
    }
    if (normalized.startsWith("UPDATE orders SET email_status = ?")) {
      const o = state.orders.get(Number(params[1]));
      if (o) o.email_status = params[0];
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("SELECT payment_proof FROM orders WHERE id = ?")) {
      const o = state.orders.get(Number(params[0]));
      return [o ? [{ payment_proof: o.payment_proof }] : []];
    }
    if (normalized.includes("FROM orders WHERE id = ?")) {
      const o = state.orders.get(Number(params[0]));
      return [o ? [{ ...o }] : []];
    }
    if (normalized.startsWith("SELECT product_id, qty FROM order_items WHERE order_id = ?")) {
      return [state.orderItems.filter((i) => i.order_id === Number(params[0]) && i.product_id != null)];
    }
    if (normalized.startsWith("UPDATE orders SET payment_status = 'paid'")) {
      const o = state.orders.get(Number(params[0]));
      if (o) {
        o.payment_status = "paid";
        o.order_status = "confirmed";
        o.confirmed_at = new Date().toISOString();
        o.rejection_reason = null;
        o.is_seen = 1;
      }
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("UPDATE orders SET payment_status = 'rejected'")) {
      const o = state.orders.get(Number(params[1]));
      if (o) {
        o.payment_status = "rejected";
        o.order_status = "cancelled";
        o.rejection_reason = params[0];
        o.is_seen = 1;
      }
      return [{ affectedRows: 1 }];
    }
    if (normalized.startsWith("UPDATE orders SET order_status = '")) {
      const status = normalized.match(/order_status = '([^']+)'/)[1];
      const o = state.orders.get(Number(params[0]));
      if (o) {
        o.order_status = status;
        o.is_seen = 1;
      }
      return [{ affectedRows: 1 }];
    }

    throw new Error(`Unexpected SQL in test stub: ${normalized}`);
  }

  async function getConnection() {
    let snapshot = null;
    return {
      query,
      async beginTransaction() {
        snapshot = {
          products: new Map([...state.products].map(([k, v]) => [k, { ...v }])),
          orders: new Map([...state.orders].map(([k, v]) => [k, { ...v }])),
          orderItems: state.orderItems.map((i) => ({ ...i })),
        };
      },
      async commit() {
        snapshot = null;
      },
      async rollback() {
        if (snapshot) {
          state.products = snapshot.products;
          state.orders = snapshot.orders;
          state.orderItems = snapshot.orderItems;
          snapshot = null;
        }
      },
      release() {},
    };
  }

  return { state, query, getConnection };
}

function makeOrderForm(items, proofBlob = new Blob([TINY_PNG], { type: "image/png" })) {
  const form = new FormData();
  form.append("customer_name", "Ramesh Patel");
  form.append("phone", "+91 98765 43210");
  form.append("email", "ramesh@example.com");
  form.append("address", "12 Station Road, Ahmedabad 380009");
  form.append("payment_method", "qr");
  form.append("items", JSON.stringify(items));
  form.append("consent", "true");
  form.append("consent_version", "2026-12");
  if (proofBlob) form.append("payment_proof", proofBlob, "proof.png");
  return form;
}

describe("Hear Connect API critical paths", () => {
  let server;
  let baseUrl;
  let store;
  let adminToken;
  let uploadsBefore = new Set();
  let proofsBefore = new Set();

  before(async () => {
    uploadsBefore = new Set(await fs.readdir(UPLOAD_DIR));
    proofsBefore = new Set(await fs.readdir(PROOF_DIR));
    store = createMemoryStore();
    mock.method(pool, "query", store.query);
    mock.method(pool, "getConnection", store.getConnection);

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    adminToken = jwt.sign(
      { sub: ADMIN.id, email: ADMIN.email, pv: passwordTokenTag(ADMIN.password_hash) },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
  });

  beforeEach(() => {
    store.state.products.get(1).stock = 3;
    store.state.products.get(2).stock = 5;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    mock.restoreAll();

    // Clean any test files written into server/uploads and server/proofs during this run.
    for (const [dir, beforeSet] of [
      [UPLOAD_DIR, uploadsBefore],
      [PROOF_DIR, proofsBefore],
    ]) {
      const afterFiles = await fs.readdir(dir);
      for (const file of afterFiles) {
        if (!beforeSet.has(file)) {
          await fs.unlink(path.join(dir, file)).catch(() => {});
        }
      }
    }
  });

  test("blocks unauthenticated admin requests", async () => {
    const res = await fetch(`${baseUrl}/api/admin/orders`);
    assert.equal(res.status, 401);
  });

  test("authenticates admin login via httpOnly cookie and clears it on logout", async () => {
    const res = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ADMIN.email, password: "admin123" }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.token, undefined);
    assert.equal(body.admin.email, ADMIN.email);
    const setCookie = res.headers.get("set-cookie") || "";
    assert.match(setCookie, /hc_admin_token=[^;]+/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);

    const cookiePair = setCookie.split(";")[0];
    const meRes = await fetch(`${baseUrl}/api/admin/me`, { headers: { Cookie: cookiePair } });
    assert.equal(meRes.status, 200);
    assert.equal((await meRes.json()).admin.email, ADMIN.email);

    const logoutRes = await fetch(`${baseUrl}/api/admin/logout`, { method: "POST" });
    assert.equal(logoutRes.status, 200);
    assert.match(logoutRes.headers.get("set-cookie") || "", /hc_admin_token=;/);
  });

  test("returns 400 instead of 500 for non-numeric product/service IDs", async () => {
    const headers = { Authorization: `Bearer ${adminToken}` };
    const prodRes = await fetch(`${baseUrl}/api/admin/products/abc`, { headers });
    const svcRes = await fetch(`${baseUrl}/api/admin/services/not-a-number`, { headers });
    assert.equal(prodRes.status, 400);
    assert.equal(svcRes.status, 400);
  });

  test("cleans up uploaded files and rolls back when product update fails validation", async () => {
    const beforeFiles = new Set(await fs.readdir(UPLOAD_DIR));
    const form = new FormData();
    form.append("name", "Updated BTE Aid");
    form.append("price", "9000");
    form.append("stock", "4");
    form.append("removeImageIds", "not-valid-json");
    form.append("images", new Blob([TINY_PNG], { type: "image/png" }), "new.png");

    const res = await fetch(`${baseUrl}/api/admin/products/1`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    assert.equal(res.status, 400);
    assert.equal(store.state.products.get(1).name, "BTE Aid");

    const afterFiles = new Set(await fs.readdir(UPLOAD_DIR));
    assert.deepEqual(afterFiles, beforeFiles);
  });

  test("cleans up uploaded QR when settings validation fails", async () => {
    const beforeFiles = new Set(await fs.readdir(UPLOAD_DIR));
    const form = new FormData();
    form.append("email", "not-an-email");
    form.append("payment_qr_image", new Blob([TINY_PNG], { type: "image/png" }), "qr.png");

    const res = await fetch(`${baseUrl}/api/admin/settings`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    assert.equal(res.status, 400);

    const afterFiles = new Set(await fs.readdir(UPLOAD_DIR));
    assert.deepEqual(afterFiles, beforeFiles);
  });

  test("rejects order exceeding stock and removes uploaded payment proof", async () => {
    const beforeFiles = new Set(await fs.readdir(PROOF_DIR));
    const res = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: makeOrderForm([{ id: 1, qty: 10 }]),
    });
    assert.equal(res.status, 409);
    assert.equal(store.state.products.get(1).stock, 3);

    const afterFiles = new Set(await fs.readdir(PROOF_DIR));
    assert.deepEqual(afterFiles, beforeFiles);
  });

  test("rejects spoofed non-image uploads and price=0 orders cleanly", async () => {
    const beforeProofs = new Set(await fs.readdir(PROOF_DIR));
    const spoofed = new Blob(["<html>not an image</html>"], { type: "image/png" });
    const spoofRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: makeOrderForm([{ id: 1, qty: 1 }], spoofed),
    });
    assert.equal(spoofRes.status, 400);
    assert.deepEqual(new Set(await fs.readdir(PROOF_DIR)), beforeProofs);

    const zeroPriceRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: makeOrderForm([{ id: 3, qty: 1 }]),
    });
    assert.equal(zeroPriceRes.status, 400);

    const noConsentForm = makeOrderForm([{ id: 1, qty: 1 }]);
    noConsentForm.delete("consent");
    const noConsentRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: noConsentForm,
    });
    assert.equal(noConsentRes.status, 400);

    const badPhoneForm = makeOrderForm([{ id: 1, qty: 1 }]);
    badPhoneForm.set("phone", "      ");
    const badPhoneRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: badPhoneForm,
    });
    assert.equal(badPhoneRes.status, 400);
  });

  test("creates order, deducts stock, and enforces confirm/ship/deliver and single stock restore", async () => {
    const headers = {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    };

    // Place order #1 for 2x product #1 (8900) + 1x product #2 (650) = 18450
    const res1 = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: makeOrderForm([
        { id: 1, qty: 2 },
        { id: 2, qty: 1 },
      ]),
    });
    assert.equal(res1.status, 201);
    const order1 = await res1.json();
    assert.equal(order1.total, 18450);
    assert.ok(order1.consent_at);
    assert.equal(store.state.products.get(1).stock, 1);
    assert.equal(store.state.products.get(2).stock, 4);

    // Payment proof is private: unauthenticated static/route requests fail, authenticated admin route succeeds
    const storedOrder1 = store.state.orders.get(order1.id);
    const filename = path.basename(storedOrder1.payment_proof);
    assert.equal((await fetch(`${baseUrl}/uploads/${filename}`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/api/admin/orders/${order1.id}/proof`)).status, 401);
    const proofRes = await fetch(`${baseUrl}/api/admin/orders/${order1.id}/proof`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(proofRes.status, 200);
    await proofRes.arrayBuffer();

    // Cannot mark shipped before payment confirmed
    const earlyShip = await fetch(`${baseUrl}/api/admin/orders/${order1.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ action: "shipped" }),
    });
    assert.equal(earlyShip.status, 409);

    // Confirm -> Shipped -> Delivered
    const confirm = await fetch(`${baseUrl}/api/admin/orders/${order1.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ action: "confirm" }),
    });
    assert.equal(confirm.status, 200);

    const ship = await fetch(`${baseUrl}/api/admin/orders/${order1.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ action: "shipped" }),
    });
    assert.equal(ship.status, 200);

    const deliver = await fetch(`${baseUrl}/api/admin/orders/${order1.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ action: "delivered" }),
    });
    assert.equal(deliver.status, 200);

    // Place order #2 for remaining 1x product #1, then reject it -> stock restored once
    const res2 = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: makeOrderForm([{ id: 1, qty: 1 }]),
    });
    assert.equal(res2.status, 201);
    const order2 = await res2.json();
    assert.equal(store.state.products.get(1).stock, 0);

    const reject = await fetch(`${baseUrl}/api/admin/orders/${order2.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ action: "reject", reason: "Screenshot amount mismatch" }),
    });
    assert.equal(reject.status, 200);
    assert.equal(store.state.products.get(1).stock, 1);

    // Second reject/cancel cannot restore stock a second time
    const rejectAgain = await fetch(`${baseUrl}/api/admin/orders/${order2.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ action: "reject", reason: "Duplicate attempt" }),
    });
    assert.equal(rejectAgain.status, 409);
    assert.equal(store.state.products.get(1).stock, 1);
  });

  test("serves the public catalogue, services and clinic settings", async () => {
    const productsRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(productsRes.status, 200);
    const products = await productsRes.json();
    assert.equal(products.length, 3);
    assert.ok(Array.isArray(products[0].images));

    const detail = await fetch(`${baseUrl}/api/products/bte-aid`);
    assert.equal(detail.status, 200);
    assert.equal((await detail.json()).name, "BTE Aid");

    const missing = await fetch(`${baseUrl}/api/products/not-a-product`);
    assert.equal(missing.status, 404);

    const services = await (await fetch(`${baseUrl}/api/services`)).json();
    assert.equal(services.length, 1);
    assert.equal(services[0].title, "Hearing Assessment");

    const settings = await (await fetch(`${baseUrl}/api/settings`)).json();
    assert.equal(settings.upi_id, "clinic@upi");
  });

  test("rejects invalid and expired admin tokens", async () => {
    const invalid = await fetch(`${baseUrl}/api/admin/orders`, {
      headers: { Authorization: "Bearer not-a-real-token" },
    });
    assert.equal(invalid.status, 401);

    const expiredToken = jwt.sign({ sub: ADMIN.id, email: ADMIN.email }, process.env.JWT_SECRET, {
      expiresIn: -10,
    });
    const expired = await fetch(`${baseUrl}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expired.status, 401);
  });

  test("enforces DPDP consent and under-18 guardian checks on contact and stores the enquiry without SMTP", async () => {
    const missingConsent = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Ramesh Patel",
        phone: "+91 98765 43210",
        message: "I would like to book a hearing test this week.",
      }),
    });
    assert.equal(missingConsent.status, 400);

    const missingGuardian = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Ramesh Patel",
        phone: "+91 98765 43210",
        message: "Booking a speech delay assessment for my child.",
        consent: true,
        is_minor: true,
        guardian_consent: false,
      }),
    });
    assert.equal(missingGuardian.status, 400);

    const res = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "consultation",
        name: "Ramesh Patel",
        phone: "+91 98765 43210",
        message: "I would like to book a hearing test this week.",
        consent: true,
        consent_version: "2026-12",
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.email_sent, false);
    assert.ok(store.state.consentLogs.some((c) => c.source === "consultation"));
    const stored = store.state.enquiries.find((enquiry) => enquiry.source === "consultation");
    assert.ok(stored);
    assert.equal(stored.status, "new");
    assert.equal(stored.email_status, "failed");
    assert.equal(stored.message, "I would like to book a hearing test this week.");
  });

  test("serves website enquiries in the admin inbox and lets the owner update or delete them", async () => {
    assert.equal((await fetch(`${baseUrl}/api/admin/enquiries`)).status, 401);

    const created = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "contact",
        name: "Neha Sharma",
        phone: "+91 90000 11111",
        email: "neha@example.com",
        message: "Please tell me about hearing aid trial options.",
        consent: true,
      }),
    });
    assert.equal(created.status, 201);

    const listRes = await fetch(`${baseUrl}/api/admin/enquiries?status=new&q=Neha`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listRes.status, 200);
    const list = await listRes.json();
    const enquiry = list.find((entry) => entry.name === "Neha Sharma");
    assert.ok(enquiry);
    assert.equal(enquiry.source, "contact");
    assert.ok(Number(listRes.headers.get("x-total-count")) >= 1);

    const statsRes = await fetch(`${baseUrl}/api/admin/enquiries/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const stats = await statsRes.json();
    assert.ok(stats.new_enquiries >= 1);
    assert.ok(stats.new_consultations >= 1);

    const badStatus = await fetch(`${baseUrl}/api/admin/enquiries/${enquiry.id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "done" }),
    });
    assert.equal(badStatus.status, 400);

    const contacted = await fetch(`${baseUrl}/api/admin/enquiries/${enquiry.id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "contacted" }),
    });
    assert.equal(contacted.status, 200);
    assert.equal((await contacted.json()).status, "contacted");

    const removed = await fetch(`${baseUrl}/api/admin/enquiries/${enquiry.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(removed.status, 200);

    const gone = await fetch(`${baseUrl}/api/admin/enquiries/${enquiry.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(gone.status, 404);
  });

  test("exports orders as CSV and reports the test email status", async () => {
    assert.equal((await fetch(`${baseUrl}/api/admin/orders/export`)).status, 401);

    const csvRes = await fetch(`${baseUrl}/api/admin/orders/export`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get("content-type"), /text\/csv/);
    assert.match(
      csvRes.headers.get("content-disposition"),
      /attachment; filename="orders-\d{4}-\d{2}-\d{2}\.csv"/
    );
    assert.ok((await csvRes.text()).includes("Order no"));

    const badFilter = await fetch(`${baseUrl}/api/admin/orders/export?payment_status=nope`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(badFilter.status, 400);

    const mailRes = await fetch(`${baseUrl}/api/admin/test-email`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(mailRes.status, 502);
    assert.match((await mailRes.json()).error, /not configured/i);
  });

  test("lets the owner hide and show a product from the list without a full edit", async () => {
    const hidden = await fetch(`${baseUrl}/api/admin/products/2/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: false }),
    });
    assert.equal(hidden.status, 200);
    assert.equal((await hidden.json()).is_active, 0);

    const shown = await fetch(`${baseUrl}/api/admin/products/2/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: true }),
    });
    assert.equal(shown.status, 200);
    assert.equal((await shown.json()).is_active, 1);

    const bad = await fetch(`${baseUrl}/api/admin/products/2/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(bad.status, 400);
  });

  test("stores an uploaded payment QR on the admin settings route", async () => {
    const form = new FormData();
    form.append("email", "clinic@example.com");
    form.append("payment_qr_image", new Blob([TINY_PNG], { type: "image/png" }), "qr.png");

    const res = await fetch(`${baseUrl}/api/admin/settings`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form,
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.match(body.payment_qr_image, /^\/uploads\/.+\.png$/);
  });

  test("looks up an order by number and phone, and rejects a wrong phone", async () => {
    const paid = [...store.state.orders.values()].find((order) => order.payment_status === "paid");
    assert.ok(paid);

    const ok = await fetch(`${baseUrl}/api/orders/lookup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_no: paid.order_no, phone: "98765 43210" }),
    });
    assert.equal(ok.status, 200);
    const body = await ok.json();
    assert.equal(body.order_no, paid.order_no);
    assert.equal(body.total, 18450);
    assert.equal(body.address, undefined);
    assert.equal(body.payment_proof, undefined);
    assert.ok(body.items.length >= 1);

    const wrong = await fetch(`${baseUrl}/api/orders/lookup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_no: paid.order_no, phone: "9999999999" }),
    });
    assert.equal(wrong.status, 404);
  });

  test("returns dashboard aggregates for the selected range", async () => {
    const headers = { Authorization: `Bearer ${adminToken}` };

    const res = await fetch(`${baseUrl}/api/admin/dashboard?range=30`, { headers });
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.range, 30);
    assert.equal(body.daily.length, 30);
    assert.equal(body.kpis.revenue, 18450);
    assert.equal(body.kpis.paid_orders, 1);
    assert.equal(body.kpis.units_sold, 3);
    assert.equal(body.kpis.average_order_value, 18450);
    assert.ok(body.top_products.length >= 1);
    assert.ok(body.statuses.some((row) => row.status === "delivered"));
    assert.ok(body.payments.some((row) => row.status === "rejected"));

    const badRange = await fetch(`${baseUrl}/api/admin/dashboard?range=12`, { headers });
    assert.equal(badRange.status, 400);
  });

  test("manages blog posts safely, sanitizes HTML, clears images, and blocks reserved page slugs", async () => {
    const auth = { Authorization: `Bearer ${adminToken}` };

    const serviceDetail = await fetch(`${baseUrl}/api/services/hearing-assessment`);
    assert.equal(serviceDetail.status, 200);
    assert.equal((await serviceDetail.json()).price_note, "30–60 minutes");

    const reserved = await fetch(`${baseUrl}/api/admin/posts`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "About",
        content_type: "page",
        content: "<p>Custom page body</p>",
      }),
    });
    assert.equal(reserved.status, 400);

    const createForm = new FormData();
    createForm.append("title", "Hearing Care Guide");
    createForm.append("content_type", "blog");
    createForm.append("content", '<p>Hello <script>alert(1)</script><strong onclick="evil()">clinic</strong></p>');
    createForm.append("image", new Blob([TINY_PNG], { type: "image/png" }), "cover.png");

    const createdRes = await fetch(`${baseUrl}/api/admin/posts`, {
      method: "POST",
      headers: auth,
      body: createForm,
    });
    assert.equal(createdRes.status, 201);
    const created = await createdRes.json();
    assert.match(created.image, /^\/uploads\/.+\.png$/);
    const uploadedFile = path.join(UPLOAD_DIR, path.basename(created.image));
    await fs.access(uploadedFile);

    const publicRes = await fetch(`${baseUrl}/api/posts/${created.slug}`);
    assert.equal(publicRes.status, 200);
    const publicPost = await publicRes.json();
    assert.doesNotMatch(publicPost.content, /<script|onclick/i);
    assert.match(publicPost.content, /<strong>clinic<\/strong>/);

    // Clearing image_url removes both DB image reference and file from disk
    const clearedRes = await fetch(`${baseUrl}/api/admin/posts/${created.id}`, {
      method: "PUT",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Hearing Care Guide",
        slug: created.slug,
        content_type: "blog",
        content: "<p>Updated clean body</p>",
        image_url: "",
      }),
    });
    assert.equal(clearedRes.status, 200);
    assert.equal((await clearedRes.json()).image, null);
    await assert.rejects(() => fs.access(uploadedFile));
  });

  test("changes the admin password only with the current one", async () => {
    const headers = {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    };

    const wrong = await fetch(`${baseUrl}/api/admin/password`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ current_password: "not-the-password", new_password: "new-secret-123" }),
    });
    assert.equal(wrong.status, 401);

    const ok = await fetch(`${baseUrl}/api/admin/password`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ current_password: "admin123", new_password: "new-secret-123" }),
    });
    assert.equal(ok.status, 200);

    // Old JWT issued before password change is immediately revoked
    const staleRes = await fetch(`${baseUrl}/api/admin/me`, { headers });
    assert.equal(staleRes.status, 401);

    const login = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ADMIN.email, password: "new-secret-123" }),
    });
    assert.equal(login.status, 200);
    assert.match(login.headers.get("set-cookie") || "", /hc_admin_token=[^;]+/);
  });

  test("serves robots.txt, sitemap.xml, llms.txt and security/noindex directives", async () => {
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.headers.get("content-type") || "", /text\/plain/);
    const robotsText = await robotsRes.text();
    assert.match(robotsText, /Allow: \/api\/products/);
    assert.match(robotsText, /Disallow: \/api\/admin\//);
    assert.match(robotsText, /Sitemap: https?:\/\/.*\/sitemap\.xml/);

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers.get("content-type") || "", /application\/xml/);
    const sitemapXml = await sitemapRes.text();
    assert.match(sitemapXml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
    assert.match(sitemapXml, /\/products\/bte-aid<\/loc>/);
    assert.doesNotMatch(sitemapXml, /\/(cart|checkout|admin)\b/);

    const llmsRes = await fetch(`${baseUrl}/llms.txt`);
    assert.equal(llmsRes.status, 200);
    assert.match(llmsRes.headers.get("content-type") || "", /text\/markdown/);
    const llmsText = await llmsRes.text();
    assert.match(llmsText, /^# Hear Connect Speech & Hearing Clinic/m);
    assert.match(llmsText, /\/products\/bte-aid/);

    const envRes = await fetch(`${baseUrl}/.env`);
    assert.equal(envRes.status, 404);

    const manifestRes = await fetch(`${baseUrl}/manifest.webmanifest`);
    assert.equal(manifestRes.status, 404);

    const notFoundRes = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.headers.get("x-robots-tag"), "noindex, nofollow");

    const adminRes = await fetch(`${baseUrl}/admin`);
    assert.equal(adminRes.headers.get("x-robots-tag"), "noindex, nofollow");

    assert.equal(robotsRes.headers.get("x-powered-by"), null);
    assert.equal(robotsRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(robotsRes.headers.get("x-frame-options"), "SAMEORIGIN");
    assert.equal(robotsRes.headers.get("cross-origin-opener-policy"), "same-origin");
    assert.match(robotsRes.headers.get("content-security-policy") || "", /frame-ancestors 'self'/);
    assert.equal(robotsRes.headers.get("content-security-policy-report-only"), null);
  });
});
