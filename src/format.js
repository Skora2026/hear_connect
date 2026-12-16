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

/** The name the site shows everywhere except the legal pages. */
export const CLINIC_NAME = "Hear Connect Speech & Hearing Clinic";

export const CLINIC_DEFAULTS = {
  legalName: "HEAR CONNECT LLP",
  gstin: "09AASFH2536A1ZG",
  udyamNo: "UDYAM-UP-28-0161041",
  contactName: "Abhishek Kumar Mishra",
  contactTitle: "Audiologist & Speech Language Pathologist",
  rciRegNo: "A87754",
  upishaRegNo: "UP018",
  phone: "+91 92890 40953",
  email: "hearconnectllp@gmail.com",
  address:
    "Shop No. 26, MB Plaza, Bisrakh, Near ACE Divino, Greater Noida West, Sector-1, Gautam Buddh Nagar (U.P.)",
  registeredAddress:
    "202, Tower Lotus 1, Aimnabad, Greater Noida West, Bisrakh, Gautam Buddha Nagar, Uttar Pradesh 201306",
  hoursFallback: "By appointment · Call +91 92890 40953 for same-week clinic timings",
  mapLink:
    "https://www.google.com/maps?q=Hear+Connect+Speech+%26+Hearing+Clinic,+Shop+No.+26,+MB+Plaza,+Bisrakh,+Greater+Noida+West,+Sector-1,+Gautam+Buddh+Nagar,+Uttar+Pradesh",
};

/** Resolve public clinic contact details with verified statutory defaults. */
export function resolveClinicContact(settings = {}) {
  const phone = settings.phone || CLINIC_DEFAULTS.phone;
  const email = settings.email || CLINIC_DEFAULTS.email;
  const address = settings.address || CLINIC_DEFAULTS.address;
  const mapLink = settings.map_link || CLINIC_DEFAULTS.mapLink;

  return {
    clinicName: CLINIC_NAME,
    legalName: settings.legal_name || CLINIC_DEFAULTS.legalName,
    llpin: "ACO-3389",
    gstin: settings.gstin || CLINIC_DEFAULTS.gstin,
    udyamNo: settings.udyam_no || CLINIC_DEFAULTS.udyamNo,
    contactName: settings.contact_name || CLINIC_DEFAULTS.contactName,
    contactTitle: settings.contact_title || CLINIC_DEFAULTS.contactTitle,
    rciRegNo: settings.rci_reg_no || CLINIC_DEFAULTS.rciRegNo,
    upishaRegNo: settings.upisha_reg_no || CLINIC_DEFAULTS.upishaRegNo,
    phone,
    email,
    address,
    registeredAddress: CLINIC_DEFAULTS.registeredAddress,
    mapLink,
    hours: settings.hours || "",
    hoursDisplay: settings.hours || CLINIC_DEFAULTS.hoursFallback,
    whatsapp: settings.whatsapp || "",
    instagram: settings.instagram || "",
    facebook: settings.facebook || "",
    telUrl: telHref(phone),
    directionsUrl: directionsHref(mapLink, address),
    mapEmbedUrl: mapEmbedSrc(mapLink, address),
  };
}
