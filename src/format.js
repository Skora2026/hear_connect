const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatPrice(value) {
  return inr.format(Number(value) || 0);
}

/** "+91 98765 43210" -> "tel:+919876543210" */
export function telHref(phone) {
  if (!phone) return "";
  return `tel:${String(phone).replace(/[^0-9+]/g, "")}`;
}

/** Build a wa.me link from a stored number, with an optional prefilled message. */
export function whatsappHref(number, message) {
  if (!number) return "";
  const digits = String(number).replace(/[^0-9]/g, "");
  const suffix = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${suffix}`;
}

/** Embeddable Google Maps URL derived from the saved map link or the address. */
export function mapEmbedSrc(mapLink, address) {
  let query = address || "Ahmedabad, Gujarat";
  const match = String(mapLink || "").match(/[?&]q=([^&]+)/);
  if (match) query = decodeURIComponent(match[1].replace(/\+/g, " "));

  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

export function directionsHref(mapLink, address) {
  if (mapLink) return mapLink;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address || "")}`;
}
