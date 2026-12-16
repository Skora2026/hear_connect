import { handleDemoRequest } from "./demoFallback.js";

// Same-origin by default. Express serves the built storefront and /api from one process,
// so a deployed site must never fall back to a developer's localhost. VITE_API_URL and
// VITE_MEDIA_URL are only needed when the API lives on a different host.
export const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
export const MEDIA_URL = (import.meta.env.VITE_MEDIA_URL || "").replace(/\/+$/, "");
const ALLOW_DEMO = import.meta.env.VITE_DEMO_MODE === "true";

// Wipe any legacy token/profile keys that older builds may have left in localStorage.
try {
  localStorage.removeItem("hc_admin_token");
  localStorage.removeItem("hc_admin");
} catch {
  // Storage may be disabled in private windows.
}

function handleUnauthorized(status, path) {
  const isLogin = path.includes("/admin/login");
  const isSessionProbe = path.includes("/admin/me");
  if (status === 401 && !isLogin && !isSessionProbe && window.location.pathname.startsWith("/admin")) {
    window.location.href = "/admin/login";
  }
}

async function request(method, path, body) {
  const headers = {};
  const init = {
    method,
    headers,
    credentials: "include",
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
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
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

export function apiError(error, fallback = "Something went wrong") {
  const message = error?.response?.data?.error;
  if (message) return message;
  if (error?.name === "AbortError") return "The request timed out. Please try again.";
  return fallback;
}

export function mediaUrl(src) {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  if (src.startsWith("/uploads")) return `${MEDIA_URL}${src}`;
  return src;
}

/**
 * Derive a width variant (-800.webp, -160.webp) for imported catalogue media.
 * Admin-uploaded files under /uploads/ or external URLs stay untouched.
 */
export function sizedMedia(src, width) {
  if (!src || !width) return mediaUrl(src);
  if (typeof src === "string" && src.startsWith("/media/") && /\.webp$/i.test(src)) {
    return mediaUrl(String(src).replace(/\.webp$/i, `-${width}.webp`));
  }
  return mediaUrl(src);
}

const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
  getBlob: (path) => fetchBlob(path),
};

export default api;
