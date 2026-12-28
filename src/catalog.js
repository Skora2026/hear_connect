// Product categories that actually exist in the catalogue the clinic stocks.
// Speech therapy is a service (see /services), not a product line.
export const CATEGORY_META = {
  "Hearing Aids": {
    icon: "ear",
    image: "/media/categories/hearing-aids.webp",
    highlight: "RIC, BTE & custom shells",
    blurb:
      "Receiver-in-canal, power behind-the-ear and custom shells — programmed to your audiogram.",
    metaLine: "FROM ₹55,000 · FLEX:TRIAL AVAILABLE",
  },
  Accessories: {
    icon: "battery",
    image: "/media/categories/accessories.webp",
    highlight: "Wireless microphones & TV streaming",
    blurb:
      "Roger microphones and TV streamers that send one voice, or the television, straight into your hearing aids.",
    metaLine: "FROM ₹17,500 · IN STOCK",
  },
};

export const CATEGORY_FALLBACK = {
  icon: "package",
  highlight: "Clinic-selected care",
  blurb: "Clinic-selected products for hearing and everyday ear care.",
  metaLine: "FITTED & SUPPORTED IN CLINIC",
};

export function categoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_FALLBACK;
}

export function categoryHref(category) {
  if (!category || category === "All") return "/products";
  return `/products?category=${encodeURIComponent(category)}`;
}

export const CATEGORY_ORDER = ["Hearing Aids", "Accessories"];

/**
 * Devices are quoted at the fitting rather than sold at a guessed price, so the shop renders
 * "Price on request" and books an appointment instead of charging a number we invented.
 */
export function isOnRequest(product) {
  return !(Number(product?.price) > 0);
}

/** Verified indicative INR price bands from clinic catalogues for audiogram-quoted models. */
const INDICATIVE_INR = {
  "unitron-moxi-v-312": "Est. ₹65,000 – ₹2,85,000 / unit (INR)",
  "unitron-moxi-v-rt": "Est. ₹1,30,000 – ₹6,00,000 / pair (INR)",
  "unitron-moxi-s-rt": "Est. ₹1,55,000 – ₹6,25,000 / pair (INR)",
  "unitron-stride-v-m": "Est. ₹50,000 – ₹2,90,000 / unit (INR)",
  "unitron-stride-v-sp": "Est. ₹50,000 – ₹2,90,000 / unit (INR)",
};

export function indicativePriceLabel(product) {
  if (!isOnRequest(product)) return "";
  return INDICATIVE_INR[product?.slug] || "Quoted in INR at fitting";
}

/**
 * Collapse the long "style" string into the family a shopper actually filters by.
 * "Receiver-in-canal (RIC), size 312 battery" -> "Receiver-in-canal".
 */
export function styleFamily(style) {
  const text = String(style || "").toLowerCase();
  if (!text) return null;
  if (text.includes("in-the-ear") || text.includes("in the ear")) return "Custom in-the-ear";
  if (text.includes("behind-the-ear") || text.includes("bte")) return "Behind-the-ear";
  if (text.includes("receiver-in-canal") || text.includes("ric")) return "Receiver-in-canal";
  return "Accessory";
}

/** Shape of the spec table on a product page, in display order. */
export const SPEC_ROWS = [
  { key: "brand", label: "Brand" },
  { key: "style", label: "Style" },
  { key: "battery", label: "Battery" },
  { key: "tech_levels", label: "Technology levels" },
  { key: "hearing_loss", label: "Hearing loss" },
];
