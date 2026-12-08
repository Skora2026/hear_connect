const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const PAYMENT_LABELS = { pending: "Pending", paid: "Paid", rejected: "Rejected" };
export const ORDER_LABELS = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const EMAIL_LABELS = { pending: "Pending", sent: "Sent", partial: "Partial", failed: "Failed" };

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateTimeFormatter.format(date);
}

export function paymentBadge(value) {
  return value === "paid" ? "admin-badge admin-badge--success" : value === "rejected" ? "admin-badge admin-badge--danger" : "admin-badge";
}

export function orderBadge(value) {
  return value === "confirmed" || value === "delivered"
    ? "admin-badge admin-badge--success"
    : value === "cancelled"
      ? "admin-badge admin-badge--danger"
      : "admin-badge";
}
