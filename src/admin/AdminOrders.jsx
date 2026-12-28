import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { apiError } from "../api";
import { formatPrice } from "../format.js";
import {
  EMAIL_LABELS,
  ORDER_LABELS,
  PAYMENT_LABELS,
  formatDate,
  orderBadge,
  paymentBadge,
} from "./orderStatus.js";

const PAGE_SIZE = 50;

const FILTERS = [
  { key: "all", label: "All orders" },
  { key: "unread", label: "New" },
  { key: "pending", label: "Pending payment" },
  { key: "paid", label: "Paid" },
  { key: "rejected", label: "Rejected" },
];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      try {
        const { data } = await api.get("/admin/orders/stats");
        if (!cancelled) setStats(data || null);
      } catch {
        // Stats banner falls back to "—" if unavailable.
      }
    }

    loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (filter === "unread") params.set("unread", "1");
    else if (filter !== "all") params.set("payment_status", filter);
    if (query.trim()) params.set("q", query.trim());

    async function loadOrders() {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/admin/orders?${params.toString()}`);
        if (cancelled) return;
        const rows = response.data || [];
        const headerTotal = Number(response.headers?.get?.("x-total-count"));
        setOrders(rows);
        setTotal(Number.isFinite(headerTotal) && headerTotal >= 0 ? headerTotal : rows.length);
      } catch (requestError) {
        if (!cancelled) setError(apiError(requestError, "Could not load orders."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      cancelled = true;
    };
  }, [filter, page, query]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function chooseFilter(next) {
    setFilter(next);
    setPage(1);
  }

  async function handleExport() {
    setError("");
    setNotice("");
    const params = new URLSearchParams();
    if (filter === "unread") params.set("unread", "1");
    else if (filter !== "all") params.set("payment_status", filter);
    if (query.trim()) params.set("q", query.trim());

    try {
      const blob = await api.getBlob(`/admin/orders/export?${params.toString()}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setNotice("Orders exported as a CSV file.");
    } catch (requestError) {
      setError(apiError(requestError, "Could not export orders."));
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Orders</h1>
          <p className="admin-muted">
            QR payments waiting for verification, confirmations and rejections.
          </p>
        </div>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <div className="admin-stat-grid">
        <div className="admin-stat">
          <span>New orders</span>
          <strong>{stats?.new_orders ?? "—"}</strong>
          <small>Not opened yet</small>
        </div>
        <div className="admin-stat">
          <span>Pending payments</span>
          <strong>{stats?.pending_payments ?? "—"}</strong>
          <small>Screenshots to check</small>
        </div>
        <div className="admin-stat">
          <span>Total orders</span>
          <strong>{stats?.total_orders ?? "—"}</strong>
          <small>All time</small>
        </div>
      </div>

      <div className="admin-orders-bar">
        <div className="admin-filter-pills" role="group" aria-label="Filter orders">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={item.key === filter ? "admin-filter-pill is-active" : "admin-filter-pill"}
              onClick={() => chooseFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="admin-row-actions">
          <input
            className="admin-orders-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search order #, name or phone"
            aria-label="Search orders"
          />
          <button className="admin-button" type="button" onClick={handleExport}>
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="admin-card admin-empty">Loading orders…</div>
      ) : orders.length === 0 ? (
        <div className="admin-card admin-empty">
          <p>{filter === "all" && !query.trim() ? "No orders yet." : "No orders match this filter."}</p>
        </div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Email</th>
                <th>Placed</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className={order.is_seen ? "" : "is-unread"}>
                  <td>
                    <div className="admin-order-no">
                      {!order.is_seen && <span className="admin-unread-dot" aria-label="New order" />}
                      <Link to={`/admin/orders/${order.id}`}>{order.order_no}</Link>
                    </div>
                  </td>
                  <td>
                    <div className="admin-order-customer">
                      <strong>{order.customer_name}</strong>
                      <span className="admin-muted">{order.phone}</span>
                    </div>
                  </td>
                  <td>{order.item_count}</td>
                  <td>{formatPrice(order.total)}</td>
                  <td>
                    <span className={paymentBadge(order.payment_status)}>
                      {PAYMENT_LABELS[order.payment_status] || order.payment_status}
                    </span>
                  </td>
                  <td>
                    <span className={orderBadge(order.order_status)}>
                      {ORDER_LABELS[order.order_status] || order.order_status}
                    </span>
                  </td>
                  <td>
                    <span className="admin-muted">{EMAIL_LABELS[order.email_status] || order.email_status}</span>
                  </td>
                  <td>{formatDate(order.created_at)}</td>
                  <td>
                    <div className="admin-row-actions">
                      <Link className="admin-link-button" to={`/admin/orders/${order.id}`}>
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="admin-pagination">
          <span className="admin-muted">
            Page {page} of {totalPages} ({total} orders)
          </span>
          <div className="admin-row-actions">
            <button
              type="button"
              className="admin-filter-pill"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="admin-filter-pill"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
