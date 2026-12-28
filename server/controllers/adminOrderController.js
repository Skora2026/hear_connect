import fs from "node:fs/promises";
import path from "node:path";
import pool from "../db.js";
import { PROOF_DIR, UPLOAD_DIR } from "../middleware/upload.js";
import { httpError, readId } from "../utils.js";
import {
  sendCustomerOrderConfirmed,
  sendCustomerOrderRejected,
  sendCustomerOrderShipped,
  sendCustomerOrderDelivered,
} from "../mailer.js";

const ORDER_COLUMNS = `id, order_no, customer_name, phone, email, address, total, payment_method,
  payment_status, order_status, txn_id, payment_proof, email_status, rejection_reason,
  confirmed_at, is_seen, created_at`;

const PAYMENT_STATUSES = new Set(["pending", "paid", "rejected"]);
const ORDER_STATUSES = new Set(["new", "confirmed", "shipped", "delivered", "cancelled"]);
const PAYMENT_ACTIONS = new Set(["confirm", "reject"]);
const FULFILMENT_ACTIONS = new Set(["shipped", "delivered", "cancelled"]);

async function findOrder(id) {
  const [rows] = await pool.query(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

export async function listOrders(req, res) {
  const paymentStatus = String(req.query.payment_status || "");
  const orderStatus = String(req.query.order_status || "");
  const unread = req.query.unread === "1" || req.query.unread === "true";
  const q = String(req.query.q || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(req.query.page ?? "1", 10) || 1);
  const limit = Math.min(200, Math.max(1, Number.parseInt(req.query.limit ?? "50", 10) || 50));
  const offset = (page - 1) * limit;

  if (paymentStatus && !PAYMENT_STATUSES.has(paymentStatus)) {
    throw httpError(400, "Unknown payment status filter");
  }
  if (orderStatus && !ORDER_STATUSES.has(orderStatus)) {
    throw httpError(400, "Unknown order status filter");
  }

  const where = [];
  const params = [];
  if (paymentStatus) {
    where.push("payment_status = ?");
    params.push(paymentStatus);
  }
  if (orderStatus) {
    where.push("order_status = ?");
    params.push(orderStatus);
  }
  if (unread) {
    where.push("is_seen = 0");
  }
  if (q) {
    where.push("(order_no LIKE ? OR customer_name LIKE ? OR phone LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM orders ${whereSql}`, params);

  const [orders] = await pool.query(
    `SELECT ${ORDER_COLUMNS},
            (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = orders.id) AS item_count
       FROM orders
      ${whereSql}
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.set("X-Total-Count", String(Number(countRow.total) || 0));
  res.json(orders);
}

export async function getOrderStats(req, res) {
  const [[row]] = await pool.query(
    `SELECT
       COUNT(*) AS total_orders,
       COALESCE(SUM(is_seen = 0), 0) AS new_orders,
       COALESCE(SUM(payment_status = 'pending'), 0) AS pending_payments
     FROM orders`
  );

  res.json({
    total_orders: Number(row.total_orders) || 0,
    new_orders: Number(row.new_orders) || 0,
    pending_payments: Number(row.pending_payments) || 0,
  });
}

export async function getOrder(req, res) {
  const id = readId(req.params.id, "order id");
  const order = await findOrder(id);
  if (!order) throw httpError(404, "Order not found");

  const [items] = await pool.query(
    "SELECT id, product_id, name, price, qty FROM order_items WHERE order_id = ? ORDER BY id",
    [id]
  );

  // Opening the detail page counts as reading the order, so the badge clears.
  if (!order.is_seen) {
    await pool.query("UPDATE orders SET is_seen = 1 WHERE id = ?", [id]);
    order.is_seen = 1;
  }

  res.json({ ...order, items });
}

export async function getOrderProof(req, res) {
  const id = readId(req.params.id, "order id");
  const [rows] = await pool.query("SELECT payment_proof FROM orders WHERE id = ? LIMIT 1", [id]);
  const proof = rows[0]?.payment_proof;
  if (!proof) throw httpError(404, "Payment proof not found");

  const filename = path.basename(String(proof));
  const baseDir = String(proof).startsWith("/uploads/") ? UPLOAD_DIR : PROOF_DIR;
  const filePath = path.join(baseDir, filename);

  try {
    await fs.access(filePath);
  } catch {
    throw httpError(404, "Payment proof file not found");
  }

  res.setHeader("Cache-Control", "no-store");
  res.sendFile(filePath);
}

// Put the ordered quantities back on the shelf. Only called on the one-way transition to
// cancelled, so a product can never be credited twice.
async function restoreStock(connection, orderId) {
  const [items] = await connection.query(
    "SELECT product_id, qty FROM order_items WHERE order_id = ? AND product_id IS NOT NULL",
    [orderId]
  );

  for (const item of items) {
    await connection.query("UPDATE products SET stock = stock + ? WHERE id = ?", [
      item.qty,
      item.product_id,
    ]);
  }
}

export async function updateOrder(req, res) {
  const id = readId(req.params.id, "order id");
  const action = String(req.body?.action || "").trim();

  if (!PAYMENT_ACTIONS.has(action) && !FULFILMENT_ACTIONS.has(action)) {
    throw httpError(400, "Choose confirm, reject, shipped, delivered or cancelled for this order");
  }

  let reason = null;
  if (action === "reject") {
    reason = String(req.body?.reason || "").trim();
    if (reason.length < 3 || reason.length > 300) {
      throw httpError(400, "Give the customer a reason between 3 and 300 characters");
    }
  }

  const connection = await pool.getConnection();
  let order;
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ? FOR UPDATE`,
      [id]
    );
    order = rows[0];
    if (!order) throw httpError(404, "Order not found");

    if (PAYMENT_ACTIONS.has(action)) {
      if (order.payment_status !== "pending") {
        throw httpError(
          409,
          order.payment_status === "paid"
            ? "This order has already been confirmed"
            : "This order has already been rejected"
        );
      }

      if (action === "confirm") {
        await connection.query(
          `UPDATE orders
              SET payment_status = 'paid', order_status = 'confirmed',
                  confirmed_at = NOW(), rejection_reason = NULL, is_seen = 1
            WHERE id = ?`,
          [id]
        );
      } else {
        await restoreStock(connection, id);
        await connection.query(
          `UPDATE orders
              SET payment_status = 'rejected', order_status = 'cancelled',
                  rejection_reason = ?, is_seen = 1
            WHERE id = ?`,
          [reason, id]
        );
      }
    } else {
      // Fulfilment only applies to an order whose payment is already confirmed.
      if (order.payment_status !== "paid") {
        throw httpError(409, "Confirm the payment before changing the order status");
      }

      if (action === "shipped") {
        if (order.order_status !== "confirmed") {
          throw httpError(409, "Only a confirmed order can be marked as shipped");
        }
        await connection.query("UPDATE orders SET order_status = 'shipped', is_seen = 1 WHERE id = ?", [id]);
      }

      if (action === "delivered") {
        if (order.order_status !== "shipped") {
          throw httpError(409, "Mark the order as shipped before marking it delivered");
        }
        await connection.query("UPDATE orders SET order_status = 'delivered', is_seen = 1 WHERE id = ?", [id]);
      }

      if (action === "cancelled") {
        if (order.order_status !== "confirmed" && order.order_status !== "shipped") {
          throw httpError(409, "Only a confirmed or shipped order can be cancelled");
        }
        await restoreStock(connection, id);
        await connection.query("UPDATE orders SET order_status = 'cancelled', is_seen = 1 WHERE id = ?", [id]);
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  order = await findOrder(id);

  const emailSent = await notifyCustomer(action, order, reason);

  res.json({ order, email_sent: emailSent });
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvDateTime(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toISOString().replace("T", " ").slice(0, 19);
}

/** Download the filtered order list as a CSV file (opens in Excel / Google Sheets). */
export async function exportOrders(req, res) {
  const paymentStatus = String(req.query.payment_status || "");
  const orderStatus = String(req.query.order_status || "");
  const unread = req.query.unread === "1" || req.query.unread === "true";
  const q = String(req.query.q || "").trim().slice(0, 80);

  if (paymentStatus && !PAYMENT_STATUSES.has(paymentStatus)) {
    throw httpError(400, "Unknown payment status filter");
  }
  if (orderStatus && !ORDER_STATUSES.has(orderStatus)) {
    throw httpError(400, "Unknown order status filter");
  }

  const where = [];
  const params = [];
  if (paymentStatus) {
    where.push("payment_status = ?");
    params.push(paymentStatus);
  }
  if (orderStatus) {
    where.push("order_status = ?");
    params.push(orderStatus);
  }
  if (unread) {
    where.push("is_seen = 0");
  }
  if (q) {
    where.push("(order_no LIKE ? OR customer_name LIKE ? OR phone LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [orders] = await pool.query(
    `SELECT ${ORDER_COLUMNS} FROM orders ${whereSql} ORDER BY created_at DESC, id DESC`,
    params
  );

  const itemsByOrder = new Map();
  if (orders.length) {
    const ids = orders.map((order) => order.id);
    const [items] = await pool.query(
      `SELECT order_id, name, qty FROM order_items WHERE order_id IN (${ids.map(() => "?").join(", ")}) ORDER BY id`,
      ids
    );
    for (const item of items) {
      if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
      itemsByOrder.get(item.order_id).push(item);
    }
  }

  const header = [
    "Order no",
    "Placed (UTC)",
    "Customer",
    "Phone",
    "Email",
    "Address",
    "Items",
    "Total (INR)",
    "Payment status",
    "Order status",
    "UPI reference",
    "Rejection reason",
  ];

  const rows = orders.map((order) => {
    const items = (itemsByOrder.get(order.id) || [])
      .map((item) => `${item.qty} x ${item.name}`)
      .join("; ");
    return [
      order.order_no,
      csvDateTime(order.created_at),
      order.customer_name,
      order.phone,
      order.email,
      order.address,
      items,
      Number(order.total).toFixed(2),
      order.payment_status,
      order.order_status,
      order.txn_id || "",
      order.rejection_reason || "",
    ]
      .map(csvCell)
      .join(",");
  });

  const csv = `\uFEFF${header.map(csvCell).join(",")}\r\n${rows.join("\r\n")}\r\n`;
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`
  );
  res.send(csv);
}

async function notifyCustomer(action, order, reason) {
  try {
    if (action === "confirm") return await sendCustomerOrderConfirmed(order);
    if (action === "reject") return await sendCustomerOrderRejected(order, reason);
    if (action === "shipped") return await sendCustomerOrderShipped(order);
    if (action === "delivered") return await sendCustomerOrderDelivered(order);
  } catch (error) {
    console.error(`[orders] ${action} email failed:`, error.message);
  }
  return false;
}
