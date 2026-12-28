import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { apiError } from "../api";
import { formatPrice, telHref } from "../format.js";
import {
  EMAIL_LABELS,
  ORDER_LABELS,
  PAYMENT_LABELS,
  formatDateTime,
  orderBadge,
  paymentBadge,
} from "./orderStatus.js";

export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofError, setProofError] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!order?.id || !order?.payment_proof) {
      setProofUrl("");
      setProofError(false);
      return undefined;
    }

    let cancelled = false;
    let objectUrl = "";
    setProofError(false);

    api
      .getBlob(`/admin/orders/${order.id}/proof`)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setProofUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setProofUrl("");
          setProofError(true);
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [order?.id, order?.payment_proof]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/admin/orders/${id}`)
      .then(({ data }) => {
        if (cancelled) return;
        setOrder(data);
        window.dispatchEvent(new Event("hc-orders-changed"));
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this order."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleAction(action) {
    setError("");
    setNotice("");

    if (action === "reject" && reason.trim().length < 3) {
      setError("Write a short reason before rejecting — it is emailed to the customer.");
      return;
    }

    if (action === "cancelled" && !window.confirm("Cancel this order and return the items to stock?")) {
      return;
    }

    setBusy(action);
    try {
      const { data } = await api.patch(`/admin/orders/${id}`, {
        action,
        ...(action === "reject" ? { reason: reason.trim() } : {}),
      });
      setOrder((current) => ({ ...current, ...data.order }));
      window.dispatchEvent(new Event("hc-orders-changed"));

      if (action === "shipped")
        setNotice(
          data.email_sent
            ? "Order marked as shipped and the customer has been emailed."
            : "Order marked as shipped. The email could not be sent — check the mail settings."
        );
      else if (action === "delivered")
        setNotice(
          data.email_sent
            ? "Order marked as delivered and the customer has been emailed."
            : "Order marked as delivered. The email could not be sent — check the mail settings."
        );
      else if (action === "cancelled") setNotice("Order cancelled and the items are back in stock.");
      else if (action === "confirm")
        setNotice(
          data.email_sent
            ? "Order confirmed and the customer has been emailed."
            : "Order confirmed. The confirmation email could not be sent — check the mail settings."
        );
      else
        setNotice(
          data.email_sent
            ? "Order rejected, stock returned and the customer has been emailed the reason."
            : "Order rejected and stock returned. The email could not be sent — check the mail settings."
        );

      if (action === "reject") setReason("");
    } catch (requestError) {
      setError(apiError(requestError, "Could not update this order."));
    } finally {
      setBusy("");
    }
  }

  if (loading) {
    return <div className="admin-page admin-card admin-empty">Loading order…</div>;
  }

  if (error && !order) {
    return (
      <div className="admin-page">
        <div className="admin-card admin-empty">
          <p>{error}</p>
          <Link className="admin-link-button" to="/admin/orders">
            ← Back to orders
          </Link>
        </div>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <Link className="admin-back-link" to="/admin/orders">
            ← Orders
          </Link>
          <h1>{order.order_no}</h1>
          <p className="admin-muted">Placed {formatDateTime(order.created_at)}</p>
        </div>
        <div className="admin-order-badges">
          <span className={paymentBadge(order.payment_status)}>
            Payment: {PAYMENT_LABELS[order.payment_status] || order.payment_status}
          </span>
          <span className={orderBadge(order.order_status)}>
            {ORDER_LABELS[order.order_status] || order.order_status}
          </span>
        </div>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <div className="admin-order-layout">
        <div className="admin-order-main">
          <section className="admin-card">
            <h2>Items</h2>
            <div className="admin-table-wrap admin-table-wrap--flush">
              <table className="admin-table admin-table--compact">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {item.product_id ? (
                          <Link to={`/admin/products/${item.product_id}`}>{item.name}</Link>
                        ) : (
                          item.name
                        )}
                      </td>
                      <td>{item.qty}</td>
                      <td>{formatPrice(item.price)}</td>
                      <td>{formatPrice(Number(item.price) * item.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-order-total">
              <span>Total</span>
              <strong>{formatPrice(order.total)}</strong>
            </div>
          </section>

          <section className="admin-card">
            <h2>Customer</h2>
            <dl className="admin-detail-list">
              <div>
                <dt>Name</dt>
                <dd>{order.customer_name}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={telHref(order.phone)}>{order.phone}</a>
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${order.email}`}>{order.email}</a>
                </dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd className="admin-detail-address">{order.address}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="admin-order-side">
          <section className="admin-card">
            <h2>Payment</h2>
            <dl className="admin-detail-list">
              <div>
                <dt>Method</dt>
                <dd>{order.payment_method === "qr" ? "UPI QR" : order.payment_method}</dd>
              </div>
              <div>
                <dt>UPI reference</dt>
                <dd>{order.txn_id || "—"}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{EMAIL_LABELS[order.email_status] || order.email_status}</dd>
              </div>
              {order.confirmed_at && (
                <div>
                  <dt>Confirmed</dt>
                  <dd>{formatDateTime(order.confirmed_at)}</dd>
                </div>
              )}
              {order.payment_status === "rejected" && order.rejection_reason && (
                <div>
                  <dt>Rejection reason</dt>
                  <dd>{order.rejection_reason}</dd>
                </div>
              )}
            </dl>

            <h3 className="admin-subhead">Payment screenshot</h3>
            {order.payment_proof ? (
              proofUrl ? (
                <a
                  className="admin-proof"
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img src={proofUrl} alt="Customer payment screenshot" />
                  <span>Open full size ↗</span>
                </a>
              ) : proofError ? (
                <p className="admin-muted">Could not load payment screenshot.</p>
              ) : (
                <p className="admin-muted">Loading payment screenshot…</p>
              )
            ) : (
              <p className="admin-muted">No screenshot was uploaded.</p>
            )}
          </section>

          <section className="admin-card">
            <h2>Update order</h2>
            {order.payment_status === "pending" && (
              <div className="admin-order-actions">
                <button
                  className="admin-button"
                  type="button"
                  onClick={() => handleAction("confirm")}
                  disabled={Boolean(busy)}
                >
                  {busy === "confirm" ? "Confirming…" : "Confirm payment"}
                </button>

                <div className="admin-order-reject">
                  <label className="admin-field">
                    <span>Reason for rejection (emailed to the customer)</span>
                    <textarea
                      rows="3"
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="For example: the screenshot does not match the amount received."
                    />
                  </label>
                  <button
                    className="admin-button admin-button--danger"
                    type="button"
                    onClick={() => handleAction("reject")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "reject" ? "Rejecting…" : "Reject payment"}
                  </button>
                </div>
              </div>
            )}

            {order.payment_status === "paid" && (
              <div className="admin-order-actions">
                {order.order_status === "confirmed" && (
                  <button
                    className="admin-button"
                    type="button"
                    onClick={() => handleAction("shipped")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "shipped" ? "Updating…" : "Mark as shipped"}
                  </button>
                )}

                {order.order_status === "shipped" && (
                  <button
                    className="admin-button"
                    type="button"
                    onClick={() => handleAction("delivered")}
                    disabled={Boolean(busy)}
                  >
                    {busy === "delivered" ? "Updating…" : "Mark as delivered"}
                  </button>
                )}

                {(order.order_status === "confirmed" || order.order_status === "shipped") && (
                  <div className="admin-order-reject">
                    <p className="admin-muted">
                      Cancelling returns the items to stock. Refunding the UPI payment is handled
                      outside this panel.
                    </p>
                    <button
                      className="admin-button admin-button--danger"
                      type="button"
                      onClick={() => handleAction("cancelled")}
                      disabled={Boolean(busy)}
                    >
                      {busy === "cancelled" ? "Cancelling…" : "Cancel order"}
                    </button>
                  </div>
                )}

                {order.order_status === "delivered" && (
                  <p className="admin-muted">
                    This order is complete — payment received and delivered.
                  </p>
                )}
              </div>
            )}

            {order.payment_status === "rejected" && (
              <p className="admin-muted">
                This order was rejected{order.rejection_reason ? `: ${order.rejection_reason}` : "."} The
                items were returned to stock.
              </p>
            )}
            <button
              className="admin-link-button admin-link-button--muted"
              type="button"
              onClick={() => navigate("/admin/orders")}
            >
              Back to all orders
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
