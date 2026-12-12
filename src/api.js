import { handleDemoRequest } from "./demoFallback.js";

// Same-origin by default. Express serves the built storefront and /api from one process,
// so a deployed site must never fall back to a developer's localhost. VITE_API_URL and
// VITE_MEDIA_URL are only needed when the API lives on a different host.
export const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
export const MEDIA_URL = (import.meta.env.VITE_MEDIA_URL || "").replace(/\/+$/, "");
const ALLOW_DEMO = import.meta.env.VITE_DEMO_MODE === "true";

export const TOKEN_KEY = "hc_admin_token";
export const ADMIN_KEY = "hc_admin";

function handleUnauthorized(status, path) {
  const isLogin = path.includes("/admin/login");
  if (status === 401 && !isLogin && localStorage.getItem(TOKEN_KEY)) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_KEY);
    if (window.location.pathname.startsWith("/admin")) {
      window.location.href = "/admin/login";
    }
  }
}

async function request(method, path, body) {
  const headers = {};
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  const init = {
    method,
    headers,
    signal: AbortSignal.timeout(20000),
  };

  if (body !== undefined) {
    if (body instanceof FormData) {
      init.body = body;
    } else {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch (networkError) {
    if (networkError?.name === "AbortError" || !ALLOW_DEMO) throw networkError;
    return handleDemoRequest(method, path, body);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  const isHtmlFallback =
    typeof data === "string" && /^\s*<!doctype|^\s*<html/i.test(data);
  const missingStaticBackend =
    (response.status === 404 || response.status === 405) &&
    !(data && typeof data === "object" && "error" in data);

  if (ALLOW_DEMO && (isHtmlFallback || missingStaticBackend)) {
    return handleDemoRequest(method, path, body);
  }

  if (!response.ok) {
    handleUnauthorized(response.status, path);
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.response = { status: response.status, data };
    throw error;
  }

  return { data, headers: response.headers };
}

async function fetchBlob(path) {
  const headers = {};
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, {
    headers,
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    handleUnauthorized(response.status, path);
    const error = new Error(`Request failed (${response.status})`);
    error.response = { status: response.status };
    throw error;
  }

  return response.blob();
}

const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
  blob: (path) => fetchBlob(path),
};

/** Turn a stored image path like /uploads/a.png into a full URL. */
export function mediaUrl(src) {
  if (!src) return "";
  if (/^https?:\/\//.test(src)) return src;
  return `${MEDIA_URL}${src}`;
}

/**
 * Catalogue images are imported at three widths (1400 / 800 / 160) by `npm run media:import`.
 * Admin uploads keep their single file, so only /media paths are rewritten.
 */
export function sizedMedia(src, width) {
  if (!src || !width) return mediaUrl(src);
  if (!String(src).startsWith("/media/") || !/\.webp$/i.test(src)) return mediaUrl(src);
  return mediaUrl(String(src).replace(/\.webp$/i, `-${width}.webp`));
}

/** Human readable message from an API error. */
export function apiError(error, fallback = "Something went wrong. Please try again.") {
  return error?.response?.data?.error || fallback;
}

export default api;
