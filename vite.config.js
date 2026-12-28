import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function robotsTxt(siteUrl) {
  return [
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
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");
}

/**
 * Bakes the canonical site origin (VITE_SITE_URL) into index.html and writes robots.txt.
 * The static dist then works when it is served by nginx/Apache on its own, without Express.
 */
function siteEnvPlugin(siteUrl) {
  return {
    name: "hear-connect-site-env",
    transformIndexHtml(html) {
      return html.replaceAll("__SITE_ORIGIN__", siteUrl);
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robotsTxt(siteUrl) });
    },
  };
}

export default defineConfig(({ command, mode }) => {
  // Read every variable from the project .env (and .env.[mode] / .env.local overrides).
  const env = loadEnv(mode, __dirname, "");

  const apiUrl = String(env.VITE_API_URL || "").trim();
  const siteUrl = String(env.VITE_SITE_URL || "").trim().replace(/\/+$/, "");
  const devApiTarget = String(env.VITE_DEV_API || "").trim();

  if (!apiUrl) {
    throw new Error("VITE_API_URL is missing. Set it in the project .env file (see .env.example).");
  }
  if (!/^https?:\/\/[^/]+$/i.test(siteUrl)) {
    throw new Error(
      "VITE_SITE_URL is missing or invalid. Set the public site origin in .env, for example https://your-domain.example"
    );
  }
  if (command === "serve" && !devApiTarget) {
    throw new Error("VITE_DEV_API is missing. Set the local API origin in .env, for example http://127.0.0.1:5050");
  }

  return {
    plugins: [react(), siteEnvPlugin(siteUrl)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      host: "127.0.0.1",
      port: 5173,
      proxy: devApiTarget
        ? {
            "/api": { target: devApiTarget, changeOrigin: true },
            "/uploads": { target: devApiTarget, changeOrigin: true },
            "/robots.txt": { target: devApiTarget, changeOrigin: true },
            "/sitemap.xml": { target: devApiTarget, changeOrigin: true },
            "/llms.txt": { target: devApiTarget, changeOrigin: true },
          }
        : undefined,
    },
  };
});
