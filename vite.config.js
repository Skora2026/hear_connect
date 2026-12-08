import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// In development the storefront calls /api on its own origin, and Vite forwards those
// requests to the Express server. In production Express serves the built site itself, so
// the same relative URLs work without CORS or a baked-in hostname.
const API_TARGET = process.env.VITE_DEV_API || "http://127.0.0.1:5050";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": { target: API_TARGET, changeOrigin: true },
      "/uploads": { target: API_TARGET, changeOrigin: true },
      "/robots.txt": { target: API_TARGET, changeOrigin: true },
      "/sitemap.xml": { target: API_TARGET, changeOrigin: true },
      "/llms.txt": { target: API_TARGET, changeOrigin: true },
    },
  },
});
