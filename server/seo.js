import pool from "./db.js";

/** Absolute origin for sitemap/robots links, preferring SITE_URL when it is configured. */
export function siteOrigin(req) {
  const configured = String(process.env.SITE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  return `${req.protocol}://${req.get("host")}`;
}

export function robots(req, res) {
  const origin = siteOrigin(req);
  res.type("text/plain").send(
    [
      "User-agent: *",
      "Disallow: /admin",
      "Disallow: /api/",
      "Disallow: /uploads/",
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
  { path: "/about", priority: "0.7" },
  { path: "/contact", priority: "0.7" },
  { path: "/faq", priority: "0.5" },
  { path: "/privacy", priority: "0.3" },
  { path: "/terms", priority: "0.3" },
  { path: "/shipping-returns", priority: "0.3" },
];

export async function sitemap(req, res) {
  const origin = siteOrigin(req);
  const [products] = await pool.query(
    "SELECT slug FROM products WHERE is_active = 1 ORDER BY id ASC"
  );

  const urls = [
    ...PAGES,
    ...products.map((product) => ({ path: `/products/${product.slug}`, priority: "0.8" })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (entry) =>
      `  <url><loc>${origin}${entry.path}</loc><priority>${entry.priority}</priority></url>`
  )
  .join("\n")}
</urlset>
`;

  res.type("application/xml").send(body);
}
