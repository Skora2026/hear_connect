import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, MessageCircle, Search } from "lucide-react";
import api, { apiError } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { formatPrice, whatsappHref } from "../format.js";
import usePageMeta from "../usePageMeta.js";

const LAST_ORDER_KEY = "hc_last_order";

const PAYMENT_COPY = {
  pending: {
    label: "Pending verification",
    note: "We are checking your UPI screenshot. This usually takes less than one working day, and you will get an email as soon as it is confirmed.",
  },
  paid: {
    label: "Payment confirmed",
    note: "We have verified your payment. The clinic will contact you to arrange fitting, collection or delivery.",
  },
  rejected: {
    label: "Could not confirm",
    note: "We could not match this payment to an order. Nothing will be dispatched. If you believe this is a mistake, call the clinic with your order number.",
  },
};

const ORDER_LABELS = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

function readStored(orderNo) {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) || "null");
    return parsed && parsed.order_no === orderNo ? parsed : null;
  } catch {
    return null;
  }
}

export default function OrderConfirmation() {
  const { orderNo = "" } = useParams();
  const { settings } = useSite();

  const [order, setOrder] = useState(() => readStored(orderNo));
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  usePageMeta(
    `Order ${orderNo}`,
    `Check the status of Hear Connect order ${orderNo}. Enter the phone number used at checkout to see payment and delivery status.`,
    null,
    { noindex: true }
  );

  useEffect(() => {
    setOrder(readStored(orderNo));
    setError("");
  }, [orderNo]);

  async function handleLookup(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/orders/lookup", {
        order_no: orderNo,
        phone: phone.trim(),
      });
      setOrder(data);
    } catch (requestError) {
      setError(apiError(requestError, "We could not find that order. Please check the details."));
    } finally {
      setLoading(false);
    }
  }

  if (!order) {
    return (
      <section className="section">
        <div className="wrap checkout-success">
          <span className="eyebrow">Order status</span>
          <h1>Check your order.</h1>
          <p className="checkout-success__intro">
            Enter the phone number you used at checkout to see the status of order{" "}
            <strong>{orderNo}</strong>.
          </p>

          <form className="contact-form order-lookup" onSubmit={handleLookup} noValidate>
            <label className="field">
              <span>Phone number used for this order *</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 98765 43210"
                autoComplete="tel"
                inputMode="tel"
              />
            </label>

            {error && <p className="notice notice--error">{error}</p>}

            <button className="button" type="submit" disabled={loading}>
              {loading ? "Looking…" : "Show my order"} <Search size={16} aria-hidden="true" />
            </button>
          </form>

          <p className="order-lookup__help">
            Your order number is on the confirmation email. If you cannot find it, call the clinic
            and we will look it up for you.
          </p>

          <div className="empty-state__actions">
            <Link className="button button--ghost" to="/products">
              Back to the shop
            </Link>
            <Link className="text-link" to="/contact">
              Contact the clinic
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const payment = PAYMENT_COPY[order.payment_status] || {
    label: order.payment_status,
    note: "",
  };

  return (
    <section className="section">
      <div className="wrap checkout-success">
        <span className="checkout-success__mark" aria-hidden="true">
          <Check size={26} />
        </span>
        <span className="eyebrow">Order received</span>
        <h1>
          {order.payment_status === "rejected"
            ? "We could not confirm this order."
            : "Thank you — we have your order."}
        </h1>
        <p className="checkout-success__order">
          Order number <strong>{order.order_no}</strong>
        </p>
        <p className="checkout-success__intro">
          Placed {formatDate(order.created_at)}.
          {order.email ? (
            <>
              {" "}
              Updates go to <strong>{order.email}</strong>.
            </>
          ) : null}
        </p>

        <div className="checkout-success__card">
          <div className="summary-row">
            <span>Amount</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>
          <div className="summary-row">
            <span>Payment</span>
            <span
              className={
                order.payment_status === "paid"
                  ? "status-pill status-pill--paid"
                  : order.payment_status === "rejected"
                    ? "status-pill status-pill--rejected"
                    : "status-pill status-pill--pending"
              }
            >
              {payment.label}
            </span>
          </div>
          <div className="summary-row">
            <span>Order status</span>
            <span className="status-pill">{ORDER_LABELS[order.order_status] || order.order_status}</span>
          </div>

          {order.items?.length > 0 && (
            <ul className="checkout-success__items">
              {order.items.map((item) => (
                <li key={`${item.name}-${item.qty}`}>
                  <span>
                    {item.name} × {item.qty}
                  </span>
                  <span>{formatPrice(Number(item.price) * item.qty)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="checkout-success__note">{payment.note}</p>

        {order.payment_status === "rejected" && order.rejection_reason && (
          <p className="notice notice--error">
            <strong>Reason given:</strong> {order.rejection_reason}
          </p>
        )}

        <div className="empty-state__actions">
          <Link className="button" to="/products">
            Continue shopping
          </Link>
          {settings.whatsapp && (
            <a
              className="button button--ghost"
              href={whatsappHref(
                settings.whatsapp,
                `Hello Hear Connect, I would like an update on order ${order.order_no}.`
              )}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} aria-hidden="true" /> Ask about this order
            </a>
          )}
        </div>

        <p className="order-lookup__help">
          Keep the order number handy when you call or visit. You can reopen this page later and
          enter the phone number again if you need to.
        </p>
      </div>
    </section>
  );
}
