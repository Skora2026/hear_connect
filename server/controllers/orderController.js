import path from "node:path";
import { randomBytes } from "node:crypto";
import pool from "../db.js";
import { PROOF_DIR } from "../middleware/upload.js";
import { EMAIL_PATTERN, cleanupFiles, httpError, isValidPhone } from "../utils.js";
import {
  sendAdminNewOrderEmail,
  sendCustomerOrderReceived,
} from "../mailer.js";

const MAX_ITEMS = 20;
const MAX_QTY = 20;

function orderNumber() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `HC-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

function readCustomer(body) {
  const customerName = String(body.customer_name || "").trim();
  if (customerName.length < 2 || customerName.length > 120) {
    throw httpError(400, "Please enter your full name (2–120 characters)");
  }

  const phone = String(body.phone || "").trim();
  if (!isValidPhone(phone)) {
    throw httpError(400, "Please enter a phone number we can call you on");
  }

  const email = String(body.email || "").trim().toLowerCase();
  if (email.length > 190 || !EMAIL_PATTERN.test(email)) {
    throw httpError(400, "Please enter a valid email address");
  }

  const address = String(body.address || "").trim();
  if (address.length < 10 || address.length > 600) {
    throw httpError(400, "Please enter your full address (at least 10 characters)");
  }

  const paymentMethod = String(body.payment_method || "qr").trim().toLowerCase();
  if (paymentMethod !== "qr") {
    throw httpError(400, "Only UPI QR payment is available right now");
  }

  const txnId = String(body.txn_id || "").trim().slice(0, 120) || null;
  const consent = body.consent === true || body.consent === "true";
  if (!consent) {
    throw httpError(400, "Please accept the Terms, Privacy Notice and Cancellation & Refund Policy");
  }
  const consentVersion = String(body.consent_version || "2026-12").trim().slice(0, 32) || "2026-12";
  const guardianConfirmed = body.guardian_consent === true || body.guardian_consent === "true" ? 1 : 0;

  return { customerName, phone, email, address, paymentMethod, txnId, consentVersion, guardianConfirmed };
}

function readItems(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw || "[]");
  } catch {
    throw httpError(400, "Your cart could not be read. Please refresh the page and try again.");
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw httpError(400, "Your cart is empty");
  }
  if (parsed.length > MAX_ITEMS) {
    throw httpError(400, `You can order at most ${MAX_ITEMS} different products at a time`);
  }

  const merged = new Map();
  for (const entry of parsed) {
    const id = Number(entry?.id);
    const qty = Number(entry?.qty);

    if (!Number.isInteger(id) || id <= 0) {
      throw httpError(400, "Your cart contains an invalid product");
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      throw httpError(400, `Each quantity must be a whole number between 1 and ${MAX_QTY}`);
    }

    merged.set(id, Math.min(MAX_QTY, (merged.get(id) || 0) + qty));
  }

  return merged;
}

const ORDER_NO_PATTERN = /^HC-\d{6}-[A-F0-9]{6}$/;

/**
 * Public order status lookup. The order number alone is not enough, so the customer must
 * supply the phone number used at checkout. Only the fields needed to reassure them are
 * returned — never the address, email or payment screenshot path.
 */
export async function lookupOrder(req, res) {
  const orderNo = String(req.body?.order_no || "").trim().toUpperCase();
  const phone = String(req.body?.phone || "").replace(/\D/g, "");

  if (!ORDER_NO_PATTERN.test(orderNo)) {
    throw httpError(400, "Enter the order number exactly as it appears on your confirmation");
  }
  if (phone.length < 6) {
    throw httpError(400, "Enter the phone number used for this order");
  }

  const [rows] = await pool.query(
    `SELECT id, order_no, customer_name, total, payment_status, order_status,
            rejection_reason, created_at, phone
       FROM orders WHERE order_no = ? LIMIT 1`,
    [orderNo]
  );
  const order = rows[0];
  const storedPhone = String(order?.phone || "").replace(/\D/g, "");

  // Compare the last 10 digits so +91 prefixes and spacing do not matter.
  if (!order || storedPhone.slice(-10) !== phone.slice(-10)) {
    throw httpError(404, "We could not find an order with that number and phone number");
  }

  const [items] = await pool.query(
    "SELECT name, price, qty FROM order_items WHERE order_id = ? ORDER BY id ASC",
    [order.id]
  );

  res.json({
    order_no: order.order_no,
    customer_name: order.customer_name,
    total: order.total,
    payment_status: order.payment_status,
    order_status: order.order_status,
    rejection_reason: order.rejection_reason,
    created_at: order.created_at,
    items,
  });
}

export async function createOrder(req, res) {
  if (!req.file) {
    throw httpError(400, "Please upload a screenshot of your UPI payment");
  }

  const proofPath = `/proofs/${req.file.filename}`;
  const attachmentPath = path.join(PROOF_DIR, path.basename(req.file.filename));

  try {
    const customer = readCustomer(req.body);
    const quantities = readItems(req.body.items);
    const ids = [...quantities.keys()];

    const placeholders = ids.map(() => "?").join(", ");
    const connection = await pool.getConnection();
    let created;

    try {
      await connection.beginTransaction();

      const [productRows] = await connection.query(
        `SELECT id, name, price, stock, is_active FROM products WHERE id IN (${placeholders}) FOR UPDATE`,
        ids
      );
      const products = new Map(productRows.map((row) => [row.id, row]));

      const items = [];
      let total = 0;

      for (const [id, qty] of quantities) {
        const product = products.get(id);
        if (!product || !product.is_active) {
          throw httpError(400, "One of the products in your cart is no longer available");
        }
        if (product.stock < qty) {
          throw httpError(
            409,
            product.stock === 0
              ? `"${product.name}" just went out of stock`
              : `Only ${product.stock} left of "${product.name}"`
          );
        }

        const price = Number(product.price);
        if (!Number.isFinite(price) || price <= 0) {
          throw httpError(400, `"${product.name}" is quoted at the clinic and cannot be ordered online`);
        }
        total += price * qty;
        items.push({ product_id: product.id, name: product.name, price, qty });
      }

      total = Math.round(total * 100) / 100;

      const consentAt = new Date();
      let orderNo;
      let orderId;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        orderNo = orderNumber();
        try {
          const [result] = await connection.query(
            `INSERT INTO orders
               (order_no, customer_name, phone, email, address, total, payment_method,
                payment_status, order_status, txn_id, payment_proof, email_status,
                consent_at, consent_version, guardian_confirmed, is_seen)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 'new', ?, ?, 'pending', ?, ?, ?, 0)`,
            [
              orderNo,
              customer.customerName,
              customer.phone,
              customer.email,
              customer.address,
              total,
              customer.paymentMethod,
              customer.txnId,
              proofPath,
              consentAt,
              customer.consentVersion,
              customer.guardianConfirmed,
            ]
          );
          orderId = result.insertId;
          break;
        } catch (error) {
          if (error.code !== "ER_DUP_ENTRY" || attempt === 3) throw error;
        }
      }

      await connection.query(
        "INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES ?",
        [items.map((item) => [orderId, item.product_id, item.name, item.price, item.qty])]
      );

      for (const item of items) {
        await connection.query("UPDATE products SET stock = stock - ? WHERE id = ?", [
          item.qty,
          item.product_id,
        ]);
      }

      await connection.commit();
      created = {
        id: orderId,
        order_no: orderNo,
        customer_name: customer.customerName,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        total,
        payment_method: customer.paymentMethod,
        payment_status: "pending",
        order_status: "new",
        txn_id: customer.txnId,
        payment_proof: proofPath,
        email_status: "pending",
        consent_at: consentAt.toISOString(),
        items,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    let adminSent = false;
    let customerSent = false;
    try {
      adminSent = await sendAdminNewOrderEmail(created, created.items, attachmentPath);
    } catch (error) {
      console.error("[orders] Admin notification failed:", error.message);
    }
    try {
      customerSent = await sendCustomerOrderReceived(created, created.items);
    } catch (error) {
      console.error("[orders] Customer receipt failed:", error.message);
    }

    const emailStatus =
      adminSent && customerSent ? "sent" : adminSent || customerSent ? "partial" : "failed";

    await pool
      .query("UPDATE orders SET email_status = ? WHERE id = ?", [emailStatus, created.id])
      .catch((error) => console.error("[orders] Could not store email_status:", error.message));
    created.email_status = emailStatus;

    res.status(201).json({
      id: created.id,
      order_no: created.order_no,
      total: created.total,
      payment_method: created.payment_method,
      payment_status: created.payment_status,
      order_status: created.order_status,
      email_status: created.email_status,
      consent_at: created.consent_at,
      created_at: new Date().toISOString(),
      items: created.items.map((item) => ({
        name: item.name,
        price: item.price,
        qty: item.qty,
      })),
    });
  } catch (error) {
    await cleanupFiles(req.file);
    throw error;
  }
}
