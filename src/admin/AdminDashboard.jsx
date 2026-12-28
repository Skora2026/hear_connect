import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Inbox, PackageCheck, ReceiptIndianRupee, ShoppingBag, Wallet } from "lucide-react";
import api, { apiError } from "../api";
import { formatPrice } from "../format.js";
import { ORDER_LABELS, PAYMENT_LABELS } from "./orderStatus.js";

const RANGES = [7, 30, 90];

const numberFormat = new Intl.NumberFormat("en-IN");

const dayFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

function shortDay(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : dayFormat.format(date);
}

function count(value) {
  return numberFormat.format(Number(value) || 0);
}

function TrendChart({ data, valueKey, title, format, summary }) {
  const width = 760;
  const height = 260;
  const pad = { top: 18, right: 18, bottom: 34, left: 72 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const values = data.map((row) => Number(row[valueKey]) || 0);
  const max = Math.max(...values, 1);
  const step = data.length > 1 ? innerW / (data.length - 1) : 0;
  const x = (index) => pad.left + index * step;
  const y = (value) => pad.top + innerH - (value / max) * innerH;

  const line = data
    .map((row, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(Number(row[valueKey]) || 0).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${x(data.length - 1).toFixed(1)},${(pad.top + innerH).toFixed(1)} L${pad.left},${(
    pad.top + innerH
  ).toFixed(1)} Z`;

  // Drop ticks that would print the same label (a lone order rounds ₹0.5 to ₹1).
  const ticks = [max, max / 2, 0].filter(
    (value, index, all) => all.findIndex((other) => format(other) === format(value)) === index
  );
  const labelIndexes = data.length > 2 ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : [0, data.length - 1];

  return (
    <figure className="admin-chart">
      <figcaption className="admin-chart__caption">
        <strong>{title}</strong>
        <span className="admin-muted">{summary}</span>
      </figcaption>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title}. ${summary}. A table of the same values follows.`}
        className="admin-chart__svg"
      >
        {ticks.map((value) => {
          const yy = y(value);
          return (
            <g key={value}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={yy}
                y2={yy}
                className="admin-chart__grid"
              />
              <text x={pad.left - 10} y={yy + 4} textAnchor="end" className="admin-chart__axis">
                {format(value)}
              </text>
            </g>
          );
        })}

        <path d={area} className="admin-chart__area" />
        <path d={line} className="admin-chart__line" />

        {labelIndexes.map((index) => (
          <text
            key={index}
            x={x(index)}
            y={height - 10}
            textAnchor={index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"}
            className="admin-chart__axis"
          >
            {shortDay(data[index].date)}
          </text>
        ))}
      </svg>

      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">{valueKey === "revenue" ? "Revenue" : "Orders"}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.date}>
              <th scope="row">{row.date}</th>
              <td>{format(row[valueKey])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function Breakdown({ title, rows, labels, emptyText }) {
  const total = rows.reduce((sum, row) => sum + Number(row.count || 0), 0);

  return (
    <section className="admin-card">
      <h2>{title}</h2>
      {total === 0 ? (
        <p className="admin-muted">{emptyText}</p>
      ) : (
        <ul className="admin-breakdown">
          {rows.map((row) => (
            <li key={row.status}>
              <div className="admin-breakdown__head">
                <span>{labels[row.status] || row.status}</span>
                <strong>{count(row.count)}</strong>
              </div>
              <div className="admin-breakdown__track">
                <span style={{ width: `${Math.round((Number(row.count) / total) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminDashboard() {
  const [range, setRange] = useState(30);
  const [data, setData] = useState(null);
  const [metric, setMetric] = useState("revenue");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/admin/dashboard?range=${range}`)
      .then(({ data: payload }) => {
        if (!cancelled) setData(payload);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load the dashboard."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range]);

  const kpis = data?.kpis;
  const daily = data?.daily || [];

  const trend = useMemo(() => {
    const rows = daily;
    const totalRevenue = rows.reduce((sum, row) => sum + Number(row.revenue || 0), 0);
    const totalOrders = rows.reduce((sum, row) => sum + Number(row.orders || 0), 0);
    return {
      revenue: formatPrice(totalRevenue),
      orders: `${count(totalOrders)} ${totalOrders === 1 ? "order" : "orders"}`,
    };
  }, [daily]);

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Dashboard</h1>
          <p className="admin-muted">Orders, payments and the products bringing money in.</p>
        </div>
        <div className="admin-range" role="group" aria-label="Dashboard range">
          {RANGES.map((value) => (
            <button
              key={value}
              type="button"
              className={value === range ? "admin-filter-pill is-active" : "admin-filter-pill"}
              onClick={() => setRange(value)}
              aria-pressed={value === range}
            >
              {value} days
            </button>
          ))}
        </div>
      </header>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading && !data ? (
        <div className="admin-card admin-empty">Loading dashboard…</div>
      ) : (
        <>
          <div className="admin-stat-grid">
            <div className="admin-stat">
              <span>
                <ReceiptIndianRupee size={15} aria-hidden="true" /> Revenue
              </span>
              <strong>{formatPrice(kpis?.revenue || 0)}</strong>
              <small>Paid, not cancelled, in range</small>
            </div>
            <div className="admin-stat">
              <span>
                <ShoppingBag size={15} aria-hidden="true" /> Orders
              </span>
              <strong>{count(kpis?.orders || 0)}</strong>
              <small>Placed in range</small>
            </div>
            <div className="admin-stat">
              <span>
                <Wallet size={15} aria-hidden="true" /> Pending payments
              </span>
              <strong>{count(kpis?.pending_payments || 0)}</strong>
              <small>
                <Link className="text-link" to="/admin/orders">
                  Verify screenshots <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </small>
            </div>
            <div className="admin-stat">
              <span>
                <Inbox size={15} aria-hidden="true" /> New enquiries
              </span>
              <strong>{count(kpis?.new_enquiries || 0)}</strong>
              <small>
                <Link className="text-link" to="/admin/enquiries">
                  Open inbox <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </small>
            </div>
            <div className="admin-stat">
              <span>Average order</span>
              <strong>{formatPrice(kpis?.average_order_value || 0)}</strong>
              <small>Per confirmed order</small>
            </div>
            <div className="admin-stat">
              <span>
                <PackageCheck size={15} aria-hidden="true" /> Units sold
              </span>
              <strong>{count(kpis?.units_sold || 0)}</strong>
              <small>On confirmed orders</small>
            </div>
            <div className="admin-stat">
              <span>Confirmed orders</span>
              <strong>{count(kpis?.paid_orders || 0)}</strong>
              <small>Paid and not cancelled</small>
            </div>
          </div>

          <section className="admin-card admin-chart-card">
            <div className="admin-chart-card__head">
              <div>
                <h2>Last {range} days</h2>
                <p className="admin-muted">
                  Revenue {trend.revenue} · {trend.orders}
                </p>
              </div>
              <div className="admin-range" role="group" aria-label="Chart metric">
                <button
                  type="button"
                  className={metric === "revenue" ? "admin-filter-pill is-active" : "admin-filter-pill"}
                  onClick={() => setMetric("revenue")}
                  aria-pressed={metric === "revenue"}
                >
                  Revenue
                </button>
                <button
                  type="button"
                  className={metric === "orders" ? "admin-filter-pill is-active" : "admin-filter-pill"}
                  onClick={() => setMetric("orders")}
                  aria-pressed={metric === "orders"}
                >
                  Orders
                </button>
              </div>
            </div>

            {kpis?.orders ? (
              <TrendChart
                data={daily}
                valueKey={metric}
                title={metric === "revenue" ? "Revenue by day" : "Orders by day"}
                format={metric === "revenue" ? (value) => formatPrice(value) : (value) => count(value)}
                summary={metric === "revenue" ? trend.revenue : trend.orders}
              />
            ) : (
              <p className="admin-muted">
                No orders in this range yet. The chart fills in as soon as the first order arrives.
              </p>
            )}
          </section>

          <div className="admin-grid-2">
            <Breakdown
              title="Order status"
              rows={data?.statuses || []}
              labels={ORDER_LABELS}
              emptyText="No orders in this range."
            />
            <Breakdown
              title="Payments"
              rows={data?.payments || []}
              labels={PAYMENT_LABELS}
              emptyText="No payments in this range."
            />
          </div>

          <section className="admin-card">
            <h2>Top products by revenue</h2>
            {(data?.top_products || []).length === 0 ? (
              <p className="admin-muted">Confirmed orders will rank products here.</p>
            ) : (
              <div className="admin-table-wrap admin-table-wrap--flush">
                <table className="admin-table admin-table--compact">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.top_products.map((product) => (
                      <tr key={product.name}>
                        <td>{product.name}</td>
                        <td>{count(product.units)}</td>
                        <td>{formatPrice(product.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
