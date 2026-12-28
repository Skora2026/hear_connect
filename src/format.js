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
  let query = address || "";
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

const text = (value) => String(value ?? "").trim();

/**
 * Clinic contact and registration details. Every value comes from the admin Settings page
 * (site_settings table); nothing clinic-specific is hardcoded in the storefront code.
 */
export function resolveClinicContact(settings = {}) {
  const phone = text(settings.phone);
  const email = text(settings.email);
  const address = text(settings.address);
  const mapLink = text(settings.map_link);

  return {
    clinicName: CLINIC_NAME,
    legalName: text(settings.legal_name),
    llpin: text(settings.llpin),
    incorporatedOn: text(settings.incorporated_on),
    dpiitNo: text(settings.dpiit_no),
    dpiitRegisteredOn: text(settings.dpiit_registered_on),
    gstin: text(settings.gstin),
    gstRegisteredOn: text(settings.gst_registered_on),
    udyamNo: text(settings.udyam_no),
    contactName: text(settings.contact_name),
    contactTitle: text(settings.contact_title),
    rciRegNo: text(settings.rci_reg_no),
    upishaRegNo: text(settings.upisha_reg_no),
    phone,
    email,
    address,
    registeredAddress: text(settings.registered_address),
    mapLink,
    hours: text(settings.hours),
    hoursDisplay: text(settings.hours),
    whatsapp: text(settings.whatsapp),
    instagram: text(settings.instagram),
    facebook: text(settings.facebook),
    telUrl: telHref(phone),
    directionsUrl: directionsHref(mapLink, address),
    mapEmbedUrl: mapEmbedSrc(mapLink, address),
  };
}
