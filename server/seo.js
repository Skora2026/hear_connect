import pool from "./db.js";

/** Absolute origin for sitemap/robots/llms links, preferring SITE_URL when configured. */
export function siteOrigin(req) {
  const configured = String(process.env.SITE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  return `${req.protocol}://${req.get("host")}`;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function formatIsoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

export function robots(req, res) {
  const origin = siteOrigin(req);
  res
    .type("text/plain; charset=utf-8")
    .set("Cache-Control", "public, max-age=3600")
    .send(
      [
        "User-agent: *",
        "Allow: /",
        "Allow: /api/products",
        "Allow: /api/services",
        "Allow: /api/posts",
        "Allow: /api/settings",
        "Disallow: /admin",
        "Disallow: /api/admin/",
        "Disallow: /api/orders/",
        "Disallow: /api/contact",
        "Disallow: /uploads/",
        "Disallow: /*?*q=",
        "",
        `Sitemap: ${origin}/sitemap.xml`,
        "",
      ].join("\n")
    );
}

const PAGES = [
  { path: "/", priority: "1.0" },
  { path: "/products", priority: "0.9" },
  { path: "/services", priority: "0.8" },
  { path: "/blogs", priority: "0.8" },
  { path: "/hearing-aid-styles", priority: "0.8" },
  { path: "/about", priority: "0.7" },
  { path: "/gallery", priority: "0.6" },
  { path: "/contact", priority: "0.7" },
  { path: "/faq", priority: "0.5" },
  { path: "/privacy", priority: "0.3" },
  { path: "/terms", priority: "0.3" },
  { path: "/shipping-returns", priority: "0.3" },
  { path: "/refund-policy", priority: "0.3" },
];

export async function sitemap(req, res) {
  const origin = siteOrigin(req);
  const [products] = await pool.query(
    "SELECT slug, created_at FROM products WHERE is_active = 1 ORDER BY id ASC"
  );
  const [services] = await pool.query(
    "SELECT slug, updated_at FROM services WHERE is_active = 1 ORDER BY sort_order, id"
  );
  const [posts] = await pool.query(
    "SELECT slug, content_type, updated_at FROM posts WHERE is_published = 1 ORDER BY created_at DESC"
  );

  const urls = [
    ...PAGES.map((page) => ({ ...page, lastmod: null })),
    ...products.map((product) => ({
      path: `/products/${encodeURIComponent(product.slug)}`,
      priority: "0.8",
      lastmod: formatIsoDate(product.created_at),
    })),
    ...services.map((service) => ({
      path: `/services/${encodeURIComponent(service.slug)}`,
      priority: "0.7",
      lastmod: formatIsoDate(service.updated_at),
    })),
    ...posts.map((post) => ({
      path:
        post.content_type === "page"
          ? `/${encodeURIComponent(post.slug)}`
          : `/blogs/${encodeURIComponent(post.slug)}`,
      priority: post.content_type === "page" ? "0.6" : "0.7",
      lastmod: formatIsoDate(post.updated_at),
    })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((entry) => {
    const loc = `<loc>${escapeXml(`${origin}${entry.path}`)}</loc>`;
    const lastmod = entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : "";
    return `  <url>${loc}${lastmod}<priority>${entry.priority}</priority></url>`;
  })
  .join("\n")}
</urlset>
`;

  res
    .type("application/xml; charset=utf-8")
    .set("Cache-Control", "public, max-age=3600")
    .send(body);
}

export async function llms(req, res) {
  const origin = siteOrigin(req);
  const [products] = await pool.query(
    "SELECT name, slug, category, brand, style FROM products WHERE is_active = 1 ORDER BY id ASC"
  );
  const [services] = await pool.query(
    "SELECT title, slug, summary FROM services WHERE is_active = 1 ORDER BY sort_order, id"
  );
  const [posts] = await pool.query(
    "SELECT title, slug, content_type, excerpt FROM posts WHERE is_published = 1 ORDER BY created_at DESC"
  );
  const [settingRows] = await pool.query("SELECT `key`, `value` FROM site_settings");
  const settings = Object.fromEntries(settingRows.map((row) => [row.key, String(row.value ?? "").trim()]));

  const entity = [
    settings.legal_name,
    settings.llpin && `LLPIN: ${settings.llpin}`,
    settings.incorporated_on && `incorporated ${settings.incorporated_on}`,
  ]
    .filter(Boolean)
    .join(", ");
  const registrations = [
    settings.gstin && `GSTIN ${settings.gstin}`,
    settings.udyam_no && `Udyam ${settings.udyam_no}`,
    settings.dpiit_no && `DPIIT Startup India ${settings.dpiit_no}`,
  ]
    .filter(Boolean)
    .join(", ");
  const clinician = [
    settings.contact_name,
    settings.contact_title,
    settings.rci_reg_no && `RCI Reg. No. ${settings.rci_reg_no}`,
    settings.upisha_reg_no && `UPISHA Reg. No. ${settings.upisha_reg_no}`,
  ]
    .filter(Boolean)
    .join("; ");

  const details = [
    entity && `- Legal entity: ${entity}`,
    registrations && `- Registrations: ${registrations}`,
    clinician && `- Clinician: ${clinician}`,
    settings.address && `- Location: ${settings.address}`,
    settings.phone && `- Telephone: ${settings.phone}`,
    settings.email && `- Email: ${settings.email}`,
  ].filter(Boolean);

  const lines = [
    "# Hear Connect Speech & Hearing Clinic",
    "",
    "> Speech and hearing clinic in Greater Noida West offering diagnostic audiology, hearing aid fitting, assistive listening accessories, speech therapy, and in-house ear care and device servicing.",
    "",
    ...(details.length ? ["Clinic details:", ...details, ""] : []),
    "## Main Pages",
    `- [Home](${origin}/): Clinic overview, services, what a first visit involves, and the range our audiologists fit`,
    `- [Shop Catalogue](${origin}/products): Filterable directory of hearing aids plus wireless microphones and TV streamers`,
    `- [Services](${origin}/services): Clinical audiometry, speech therapy, fitting, and repair services`,
    `- [Blog](${origin}/blogs): Practical hearing, speech and clinic guidance from the team`,
    `- [Hearing Aid Styles](${origin}/hearing-aid-styles): Guide to RIC, behind-the-ear (BTE), and custom in-the-ear (ITE) styles`,
    `- [About Us](${origin}/about): Clinic background, founder profile, statutory registrations, and how we fit and service hearing aids`,
    `- [Gallery](${origin}/gallery): Photos of the consultation, assessment, fitting and speech therapy rooms`,
    `- [Contact & Directions](${origin}/contact): Appointment enquiry form, phone, email, and Greater Noida West map pin`,
    "",
  ];

  if (products.length > 0) {
    lines.push("## Hearing Aids & Accessories");
    for (const product of products) {
      const meta = [product.brand, product.style || product.category].filter(Boolean).join(" · ");
      lines.push(
        `- [${product.name}](${origin}/products/${encodeURIComponent(product.slug)})${meta ? `: ${meta}` : ""}`
      );
    }
    lines.push("");
  }

  if (services.length > 0) {
    lines.push("## Clinic Services");
    for (const service of services) {
      const desc = String(service.summary || "").replace(/\s+/g, " ").trim();
      lines.push(
        `- [${service.title}](${origin}/services/${encodeURIComponent(service.slug)})${desc ? `: ${desc}` : ""}`
      );
    }
    lines.push("");
  }

  if (posts.length > 0) {
    lines.push("## Articles & Pages");
    for (const post of posts) {
      const path =
        post.content_type === "page"
          ? `/${encodeURIComponent(post.slug)}`
          : `/blogs/${encodeURIComponent(post.slug)}`;
      const desc = String(post.excerpt || "").replace(/\s+/g, " ").trim();
      lines.push(`- [${post.title}](${origin}${path})${desc ? `: ${desc}` : ""}`);
    }
    lines.push("");
  }

  lines.push(
    "## Optional",
    `- [Frequently Asked Questions](${origin}/faq): Answers on assessments, Flex:trial, June 2026 MRPs, UPI payment, and delivery`,
    `- [Shipping & Delivery](${origin}/shipping-returns): Dispatch windows, domestic India fulfillment, and clinic pickup`,
    `- [Cancellation & Refund Policy](${origin}/refund-policy): Order cancellation, replacements, Flex:trial returns, and 5–7 day refund timeline`,
    `- [Privacy Policy](${origin}/privacy): Patient data, cookies, grievance officer, and payment security practices`,
    `- [Terms of Service](${origin}/terms): Clinic fitting, advance payments, statutory registrations, and healthcare terms`,
    `- [XML Sitemap](${origin}/sitemap.xml): Machine-readable index of canonical public URLs`,
    ""
  );

  res
    .type("text/markdown; charset=utf-8")
    .set("Cache-Control", "public, max-age=3600")
    .send(lines.join("\n"));
}
