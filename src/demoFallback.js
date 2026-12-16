import { DEMO_POSTS, DEMO_PRODUCTS, DEMO_SERVICES, DEMO_SETTINGS } from "./demoData.js";

const DEMO_ORDERS_KEY = "hc_demo_orders";

function demoError(status, message) {
  const error = new Error(message);
  error.response = { status, data: { error: message } };
  return error;
}

function readDemoOrders() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(DEMO_ORDERS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDemoOrders(orders) {
  try {
    sessionStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(orders.slice(0, 20)));
  } catch {
    // Storage may be blocked in private tabs; session memory from Checkout still works.
  }
}

function normalizePhone(value) {
  return String(value || "").replace(/[^0-9]/g, "").slice(-10);
}

function buildDemoOrderNumber() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const suffix = Math.random().toString(16).slice(2, 8).toUpperCase().padEnd(6, "0");
  return `HC-${date}-${suffix}`;
}

function createDemoOrder(body) {
  const get = (key) => (body instanceof FormData ? String(body.get(key) || "") : String(body?.[key] || ""));
  let requested = [];
  try {
    requested = JSON.parse(get("items") || "[]");
  } catch {
    throw demoError(400, "Your cart could not be read. Please refresh the page and try again.");
  }

  if (!Array.isArray(requested) || requested.length === 0) {
    throw demoError(400, "Your cart is empty.");
  }

  const byId = new Map(DEMO_PRODUCTS.map((product) => [product.id, product]));
  const items = [];
  let total = 0;

  for (const entry of requested) {
    const product = byId.get(Number(entry?.id));
    const qty = Math.max(1, Math.min(20, Number(entry?.qty) || 1));
    if (!product || !product.is_active) {
      throw demoError(400, "One of the products in your cart is unavailable.");
    }
    const price = Number(product.price) || 0;
    if (price <= 0) {
      throw demoError(400, `"${product.name}" is quoted at the clinic and cannot be ordered online.`);
    }
    total += price * qty;
    items.push({ product_id: product.id, name: product.name, price, qty });
  }

  const order = {
    id: Date.now(),
    order_no: buildDemoOrderNumber(),
    customer_name: get("customer_name").trim(),
    phone: get("phone").trim(),
    email: get("email").trim().toLowerCase(),
    address: get("address").trim(),
    total: Math.round(total * 100) / 100,
    payment_method: "qr",
    payment_status: "pending",
    order_status: "new",
    txn_id: get("txn_id").trim() || null,
    email_status: "demo",
    consent_at: new Date().toISOString(),
    consent_version: get("consent_version").trim() || "dpdp-2025-v1",
    guardian_confirmed: get("guardian_confirmed") === "true" || get("is_minor") === "true",
    rejection_reason: null,
    created_at: new Date().toISOString(),
    items,
  };

  const existing = readDemoOrders();
  writeDemoOrders([order, ...existing]);
  return { data: order, headers: new Headers() };
}

function lookupDemoOrder(body) {
  const orderNo = String(body?.order_no || "").trim().toUpperCase();
  const phone = normalizePhone(body?.phone);
  const match = readDemoOrders().find(
    (order) => order.order_no === orderNo && normalizePhone(order.phone) === phone
  );
  if (!match) {
    throw demoError(404, "We could not find an order matching that number and phone.");
  }
  return { data: match, headers: new Headers() };
}

export async function handleDemoRequest(method, path, body) {
  const [cleanPath, queryString = ""] = String(path || "").split("?");
  const query = new URLSearchParams(queryString);

  if (cleanPath.startsWith("/admin")) {
    throw demoError(404, "Clinic admin is only available on the live backend server.");
  }

  if (method === "GET" && cleanPath === "/products") {
    return { data: DEMO_PRODUCTS, headers: new Headers() };
  }

  const productMatch = method === "GET" && cleanPath.match(/^\/products\/([^/]+)$/);
  if (productMatch) {
    const slug = decodeURIComponent(productMatch[1]);
    const product = DEMO_PRODUCTS.find((entry) => entry.slug === slug);
    if (!product) throw demoError(404, "Product not found");
    return { data: product, headers: new Headers() };
  }

  if (method === "GET" && cleanPath === "/services") {
    const category = query.get("category")?.trim();
    const list = category && category !== "All"
      ? DEMO_SERVICES.filter((entry) => entry.category === category)
      : DEMO_SERVICES;
    return { data: list, headers: new Headers() };
  }

  const serviceMatch = method === "GET" && cleanPath.match(/^\/services\/([^/]+)$/);
  if (serviceMatch) {
    const slug = decodeURIComponent(serviceMatch[1]);
    const service = DEMO_SERVICES.find((entry) => entry.slug === slug);
    if (!service) throw demoError(404, "Service not found");
    return { data: service, headers: new Headers() };
  }

  if (method === "GET" && cleanPath === "/posts") {
    const type = query.get("type")?.trim();
    const list = type === "blog" || type === "page"
      ? DEMO_POSTS.filter((entry) => entry.content_type === type)
      : DEMO_POSTS;
    return { data: list, headers: new Headers() };
  }

  const postMatch = method === "GET" && cleanPath.match(/^\/posts\/([^/]+)$/);
  if (postMatch) {
    const slug = decodeURIComponent(postMatch[1]);
    const post = DEMO_POSTS.find((entry) => entry.slug === slug);
    if (!post) throw demoError(404, "Article not found");
    return { data: post, headers: new Headers() };
  }

  if (method === "GET" && cleanPath === "/settings") {
    return { data: DEMO_SETTINGS, headers: new Headers() };
  }

  if (method === "POST" && cleanPath === "/contact") {
    return { data: { ok: true, demo: true, consent_at: new Date().toISOString() }, headers: new Headers() };
  }

  if (method === "POST" && cleanPath === "/orders") {
    return createDemoOrder(body);
  }

  if (method === "POST" && cleanPath === "/orders/lookup") {
    return lookupDemoOrder(body);
  }

  throw demoError(404, "Not available in static demo mode.");
}
