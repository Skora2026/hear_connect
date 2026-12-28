import pool from "../db.js";
import { httpError } from "../utils.js";

const RANGES = new Set([7, 30, 90]);

function number(value) {
  return Number(value) || 0;
}

function dateKey(value) {
  return String(value).slice(0, 10);
}

/** Fill the days with no orders so the chart always has one point per day in the range. */
function buildSeries(range, rows, anchorDate) {
  const byDay = new Map(rows.map((row) => [dateKey(row.day), row]));
  const match = String(anchorDate || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  const now = new Date();
  const baseUtc = match
    ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const series = [];

  for (let offset = range - 1; offset >= 0; offset -= 1) {
    const date = new Date(baseUtc);
    date.setUTCDate(date.getUTCDate() - offset);
    const key = date.toISOString().slice(0, 10);
    const row = byDay.get(key);
    series.push({
      date: key,
      revenue: number(row?.revenue),
      orders: number(row?.orders),
    });
  }

  return series;
}

export async function getDashboard(req, res) {
  const range = Number.parseInt(req.query.range ?? "30", 10);
  if (!Number.isFinite(range) || !RANGES.has(range)) {
    throw httpError(400, "Choose a 7, 30 or 90 day range");
  }
  const days = range - 1;

  const [[totals]] = await pool.query(
    `SELECT
       DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today,
       COUNT(*) AS orders,
       COALESCE(SUM(CASE WHEN payment_status = 'paid' AND order_status <> 'cancelled'
                         THEN total ELSE 0 END), 0) AS revenue,
       COALESCE(SUM(payment_status = 'paid' AND order_status <> 'cancelled'), 0) AS paid_orders,
       COALESCE(SUM(payment_status = 'pending'), 0) AS pending_payments
     FROM orders
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`,
    [days]
  );

  const [[unitsRow]] = await pool.query(
    `SELECT COALESCE(SUM(oi.qty), 0) AS units
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
      WHERE o.payment_status = 'paid' AND o.order_status <> 'cancelled'
        AND o.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`,
    [days]
  );

  const [[enquiryRow]] = await pool.query(
    "SELECT COALESCE(SUM(status = 'new'), 0) AS new_enquiries FROM enquiries"
  );

  const [dailyRows] = await pool.query(
    `SELECT DATE_FORMAT(DATE(created_at), '%Y-%m-%d') AS day,
            COALESCE(SUM(CASE WHEN payment_status = 'paid' AND order_status <> 'cancelled'
                              THEN total ELSE 0 END), 0) AS revenue,
            COUNT(*) AS orders
       FROM orders
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY day ASC`,
    [days]
  );

  const [statusRows] = await pool.query(
    `SELECT order_status AS status, COUNT(*) AS count
       FROM orders
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      GROUP BY order_status`,
    [days]
  );

  const [paymentRows] = await pool.query(
    `SELECT payment_status AS status, COUNT(*) AS count
       FROM orders
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      GROUP BY payment_status`,
    [days]
  );

  const [topRows] = await pool.query(
    `SELECT oi.name,
            COALESCE(SUM(oi.qty), 0) AS units,
            COALESCE(SUM(oi.qty * oi.price), 0) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
      WHERE o.payment_status = 'paid' AND o.order_status <> 'cancelled'
        AND o.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      GROUP BY oi.name
      ORDER BY revenue DESC, units DESC
      LIMIT 5`,
    [days]
  );

  const revenue = number(totals?.revenue);
  const paidOrders = number(totals?.paid_orders);
  const series = buildSeries(range, dailyRows || [], totals?.today);

  res.json({
    range,
    from: series[0]?.date || null,
    to: series.at(-1)?.date || null,
    kpis: {
      revenue,
      orders: number(totals?.orders),
      paid_orders: paidOrders,
      pending_payments: number(totals?.pending_payments),
      units_sold: number(unitsRow?.units),
      average_order_value: paidOrders > 0 ? Math.round((revenue / paidOrders) * 100) / 100 : 0,
      new_enquiries: number(enquiryRow?.new_enquiries),
    },
    daily: series,
    statuses: (statusRows || []).map((row) => ({
      status: row.status,
      count: number(row.count),
    })),
    payments: (paymentRows || []).map((row) => ({
      status: row.status,
      count: number(row.count),
    })),
    top_products: (topRows || []).map((row) => ({
      name: row.name,
      units: number(row.units),
      revenue: number(row.revenue),
    })),
  });
}
