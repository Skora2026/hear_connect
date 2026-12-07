import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, before, beforeEach, describe, mock, test } from "node:test";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-do-not-use-in-prod";

const { default: pool } = await import("../db.js");
const { default: app } = await import("../app.js");
const { UPLOAD_DIR } = await import("../middleware/upload.js");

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

  const state = {
    adminHash: ADMIN.password_hash,
    services: [
      {
        id: 1,
        title: "Hearing Assessment",
        description: "Full diagnostic audiometry in a sound-treated room.",
        image: null,
      },
    ],
    settings: {
      phone: "+91 98765 43210",
      email: "care@hearconnect.in",
      upi_id: "clinic@upi",
      payment_qr_image: "",
    },
    products: new Map([
      [1, { id: 1, name: "BTE Aid", slug: "bte-aid", description: "", price: 8900, mrp: 11500, stock: 3, category: "Hearing Aids", is_active: 1, created_at: new Date().toISOString() }],
      [2, { id: 2, name: "Care Kit", slug: "care-kit", description: "", price: 650, mrp: 850, stock: 5, category: "Accessories", is_active: 1, created_at: new Date().toISOString() }],
    ]),
    productImages: new Map(),
    orders: new Map(),
    orderItems: [],
  };

  async function query(sql, params = []) {
    const normalized = sql.replace(/\s+/g, " ").trim();

    if (normalized === "SELECT 1") return [[{ 1: 1 }]];

    // ---- public catalogue, services and settings ----
    if (normalized.startsWith("SELECT id, name, slug, description, price, mrp, stock, category, is_active, created_at FROM products WHERE is_active = 1 ORDER BY")) {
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
    if (normalized.startsWith("SELECT id, name, slug, description, price, mrp, stock, category, is_active, created_at FROM products WHERE slug = ?")) {
      const product = [...state.products.values()].find((p) => p.slug === params[0] && p.is_active);
      return [product ? [{ ...product }] : []];
    }
    if (normalized.startsWith("SELECT id, title, description, image FROM services")) {
      return [state.services.map((service) => ({ ...service }))];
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
    if (normalized.startsWith("SELECT id, email FROM admins WHERE id = ?")) {
      return [params[0] === ADMIN.id ? [{ id: ADMIN.id, email: ADMIN.email }] : []];
    }
    if (normalized.startsWith("SELECT id, email, password_hash FROM admins WHERE email = ?")) {
      return [params[0] === ADMIN.email ? [{ ...ADMIN, password_hash: state.adminHash }] : []];
    }
    if (normalized.includes("FROM products WHERE id IN (")) {
      return [params.map((id) => state.products.get(Number(id))).filter(Boolean)];
    }
    if (normalized.startsWith("SELECT id, name, slug, description, price, mrp, stock, category, is_active, created_at FROM products WHERE id = ?")) {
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
        is_active: params[7],
        created_at: new Date().toISOString(),
      });
      return [{ insertId: id }];
    }
    if (normalized.startsWith("UPDATE products SET name = ?")) {
      const id = Number(params[8]);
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
        is_active: params[7],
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
        rejection_reason: null,
        confirmed_at: null,
        is_seen: 0,
        created_at: new Date().toISOString(),
      });
      return [{ insertId: id }];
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
  if (proofBlob) form.append("payment_proof", proofBlob, "proof.png");
  return form;
}

describe("Hear Connect API critical paths", () => {
  let server;
  let baseUrl;
  let store;
  let adminToken;
  let uploadsBefore = new Set();

  before(async () => {
    uploadsBefore = new Set(await fs.readdir(UPLOAD_DIR));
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

    adminToken = jwt.sign({ sub: ADMIN.id, email: ADMIN.email }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });
  });

  beforeEach(() => {
    store.state.products.get(1).stock = 3;
    store.state.products.get(2).stock = 5;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    mock.restoreAll();

    // Clean any test files written into server/uploads during this run.
    const uploadsAfter = await fs.readdir(UPLOAD_DIR);
    for (const file of uploadsAfter) {
      if (!uploadsBefore.has(file)) {
        await fs.unlink(path.join(UPLOAD_DIR, file)).catch(() => {});
      }
    }
  });

  test("blocks unauthenticated admin requests", async () => {
    const res = await fetch(`${baseUrl}/api/admin/orders`);
    assert.equal(res.status, 401);
  });

  test("authenticates admin login with valid password", async () => {
    const res = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ADMIN.email, password: "admin123" }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.token);
    assert.equal(body.admin.email, ADMIN.email);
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
    const beforeFiles = new Set(await fs.readdir(UPLOAD_DIR));
    const res = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      body: makeOrderForm([{ id: 1, qty: 10 }]),
    });
    assert.equal(res.status, 409);
    assert.equal(store.state.products.get(1).stock, 3);

    const afterFiles = new Set(await fs.readdir(UPLOAD_DIR));
    assert.deepEqual(afterFiles, beforeFiles);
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
    assert.equal(store.state.products.get(1).stock, 1);
    assert.equal(store.state.products.get(2).stock, 4);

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
    assert.equal(products.length, 2);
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

  test("returns 503 from the contact form when SMTP is not configured", async () => {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Ramesh Patel",
        phone: "+91 98765 43210",
        message: "I would like to book a hearing test this week.",
      }),
    });
    assert.equal(res.status, 503);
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

    const login = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ADMIN.email, password: "new-secret-123" }),
    });
    assert.equal(login.status, 200);
    assert.ok((await login.json()).token);
  });
});
