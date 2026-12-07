export const CATEGORY_META = {
  "Hearing Aids": {
    icon: "ear",
    blurb: "Rechargeable RIC, behind-the-ear and custom-fit devices — programmed to your audiogram.",
  },
  Accessories: {
    icon: "battery",
    blurb: "Chargers, drying boxes, cleaning kits and the everyday care that keeps devices working.",
  },
  "Speech Therapy": {
    icon: "speech",
    blurb: "Home practice kits and tools selected by our speech-language pathologists.",
  },
};

export const CATEGORY_FALLBACK = {
  icon: "package",
  blurb: "Clinic-selected products for hearing, speech and everyday ear care.",
};

export function categoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_FALLBACK;
}

export function categoryHref(category) {
  if (!category || category === "All") return "/products";
  return `/products?category=${encodeURIComponent(category)}`;
}

export const CATEGORY_ORDER = ["Hearing Aids", "Accessories", "Speech Therapy"];
