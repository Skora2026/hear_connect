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
  let query = address || "Greater Noida West, Uttar Pradesh";
  const match = String(mapLink || "").match(/[?&]q=([^&]+)/);
  if (match) query = decodeURIComponent(match[1].replace(/\+/g, " "));

  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

export function directionsHref(mapLink, address) {
  if (mapLink) return mapLink;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address || "")}`;
}

export const CLINIC_DEFAULTS = {
  legalName: "HEAR CONNECT LLP",
  gstin: "09AASFH2536A1ZG",
  udyamNo: "UDYAM-UP-28-0161041",
  phone: "+91 87070 21975",
  email: "roshanimishra942@gmail.com",
  address:
    "202, Tower Lotus 1, Aimnabad, Greater Noida West, Bisrakh, Gautam Buddha Nagar, Uttar Pradesh 201306",
  mapLink: "https://www.google.com/maps?q=28.401373207827213,77.56694503051285",
};

/** Resolve public clinic contact details with verified statutory defaults. */
export function resolveClinicContact(settings = {}) {
  const phone = settings.phone || CLINIC_DEFAULTS.phone;
  const email = settings.email || CLINIC_DEFAULTS.email;
  const address = settings.address || CLINIC_DEFAULTS.address;
  const mapLink = settings.map_link || CLINIC_DEFAULTS.mapLink;

  return {
    legalName: settings.legal_name || CLINIC_DEFAULTS.legalName,
    gstin: settings.gstin || CLINIC_DEFAULTS.gstin,
    udyamNo: settings.udyam_no || CLINIC_DEFAULTS.udyamNo,
    phone,
    email,
    address,
    mapLink,
    hours: settings.hours || "",
    whatsapp: settings.whatsapp || "",
    instagram: settings.instagram || "",
    facebook: settings.facebook || "",
    telUrl: telHref(phone),
    directionsUrl: directionsHref(mapLink, address),
    mapEmbedUrl: mapEmbedSrc(mapLink, address),
  };
}
